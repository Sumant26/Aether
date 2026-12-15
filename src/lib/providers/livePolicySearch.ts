import type { GovernmentInitiative, PrivateInitiative } from '@/types/aether';
import { TtlLruCache } from '@/lib/cache/lruCache';
import { isSafeHttpUrl } from '@/lib/security/sanitize';

interface LiveCityResearchResult {
  policies: GovernmentInitiative[];
  companies: PrivateInitiative[];
}

const livePolicyCache = new TtlLruCache<LiveCityResearchResult>({
  maxEntries: 150,
  defaultTtlMs: 24 * 60 * 60 * 1000,
});

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    groundingMetadata?: {
      groundingChunks?: Array<{
        web?: { uri?: string; title?: string };
      }>;
    };
  }>;
}

/**
 * Optional dynamic city-level research via Gemini + Google Search Grounding
 * when GEMINI_API_KEY is configured. Returns empty lists cleanly when unset.
 */
export async function fetchLiveCityPolicyAndCompanies(params: {
  cityName: string;
  countryName?: string;
}): Promise<LiveCityResearchResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return { policies: [], companies: [] };
  }

  const cacheKey = `${params.cityName.toLowerCase()}:${(params.countryName ?? '').toLowerCase()}`;
  const { value } = await livePolicyCache.getOrCompute(cacheKey, async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);

      const prompt = `Provide real municipal air quality policies and local private clean-air/urban-forestry organizations active in ${params.cityName}${params.countryName ? `, ${params.countryName}` : ''}. Return strict JSON with keys "policies" (array of {title, summary, status, sourceUrl}) and "companies" (array of {organization, sector, actionSummary, whatTheyCanDoNext, websiteUrl}).`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            tools: [{ google_search: {} }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      clearTimeout(timer);

      if (!res.ok) return { policies: [], companies: [] };
      const data = (await res.json()) as GeminiResponse;
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return { policies: [], companies: [] };

      const parsed = JSON.parse(text) as {
        policies?: Array<{ title?: string; summary?: string; status?: string; sourceUrl?: string }>;
        companies?: Array<{
          organization?: string;
          sector?: string;
          actionSummary?: string;
          whatTheyCanDoNext?: string;
          websiteUrl?: string;
        }>;
      };

      const today = new Date().toISOString().slice(0, 10);
      const fallbackUrl =
        data.candidates?.[0]?.groundingMetadata?.groundingChunks?.[0]?.web?.uri ?? 'https://openaq.org/';

      const policies: GovernmentInitiative[] = (parsed.policies ?? [])
        .filter((p) => p.title && p.summary)
        .slice(0, 3)
        .map((p) => ({
          title: p.title!,
          scope: 'city',
          status: p.status === 'planned' ? 'planned' : 'active',
          summary: p.summary!,
          sourceUrl: p.sourceUrl && isSafeHttpUrl(p.sourceUrl) ? p.sourceUrl : fallbackUrl,
          verifiedDate: today,
        }));

      const companies: PrivateInitiative[] = (parsed.companies ?? [])
        .filter((c) => c.organization && c.actionSummary)
        .slice(0, 3)
        .map((c) => ({
          organization: c.organization!,
          sector: c.sector || 'Clean Air & Urban Ecology',
          scope: 'local',
          actionSummary: c.actionSummary!,
          whatTheyCanDoNext:
            c.whatTheyCanDoNext || 'Scale local clean-air monitoring and native tree maintenance.',
          websiteUrl: c.websiteUrl && isSafeHttpUrl(c.websiteUrl) ? c.websiteUrl : fallbackUrl,
          verifiedDate: today,
        }));

      return { policies, companies };
    } catch {
      return { policies: [], companies: [] };
    }
  });

  return value;
}
