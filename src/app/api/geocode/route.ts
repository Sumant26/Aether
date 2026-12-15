import { type NextRequest, NextResponse } from 'next/server';
import { searchLocations } from '@/lib/providers/geocoding';
import { apiRateLimiter } from '@/lib/security/rateLimit';
import { getClientIdentifier, sanitizeTextInput } from '@/lib/security/sanitize';
import { geocodeQuerySchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const clientIp = getClientIdentifier(request.headers);
  const rate = apiRateLimiter.check(`geocode:${clientIp}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))),
          'X-RateLimit-Limit': String(rate.limit),
          'X-RateLimit-Remaining': '0',
        },
      }
    );
  }

  const rawQ = sanitizeTextInput(request.nextUrl.searchParams.get('q') ?? '');
  const parsed = geocodeQuerySchema.safeParse({ q: rawQ });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid search query', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const results = await searchLocations(parsed.data.q);
    return NextResponse.json(
      { results },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
          'X-RateLimit-Remaining': String(rate.remaining),
        },
      }
    );
  } catch (error) {
    console.error('[api/geocode] Error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { error: 'Unable to resolve location search right now.' },
      { status: 502 }
    );
  }
}
