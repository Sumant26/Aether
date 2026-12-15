import { type NextRequest, NextResponse } from 'next/server';
import { analyzeLocation } from '@/lib/providers/analyzeLocation';
import { apiRateLimiter } from '@/lib/security/rateLimit';
import { getClientIdentifier, sanitizeTextInput } from '@/lib/security/sanitize';
import { analyzePostBodySchema, analyzeQuerySchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const clientIp = getClientIdentifier(request.headers);
  const rate = apiRateLimiter.check(`analyze:${clientIp}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please try again shortly.' },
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

  const sp = request.nextUrl.searchParams;
  const parsed = analyzeQuerySchema.safeParse({
    lat: sp.get('lat'),
    lon: sp.get('lon'),
    radiusKm: sp.get('radiusKm') ?? '5',
    name: sp.get('name') ? sanitizeTextInput(sp.get('name')!) : undefined,
    country: sp.get('country') ? sanitizeTextInput(sp.get('country')!, 80) : undefined,
    countryCode: sp.get('countryCode') ? sanitizeTextInput(sp.get('countryCode')!, 2) : undefined,
    admin1: sp.get('admin1') ? sanitizeTextInput(sp.get('admin1')!, 100) : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid location parameters', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { lat, lon, radiusKm, name, country, countryCode, admin1 } = parsed.data;

  const phase = sp.get('phase') === 'fast' ? 'fast' : 'complete';

  try {
    const report = await analyzeLocation({
      lat,
      lon,
      radiusKm,
      phase,
      locationOverride: name ? { name, country, countryCode, admin1 } : undefined,
    });

    return NextResponse.json(report, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900',
        'X-RateLimit-Remaining': String(rate.remaining),
      },
    });
  } catch (error) {
    console.error('[api/analyze GET] Error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { error: 'Failed to generate location air quality intelligence report.' },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIdentifier(request.headers);
  const rate = apiRateLimiter.check(`analyze:${clientIp}`);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = analyzePostBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid polygon or location parameters', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { lat, lon, radiusKm, name, country, countryCode, admin1, polygon } = parsed.data;

  try {
    const report = await analyzeLocation({
      lat,
      lon,
      radiusKm,
      customPolygon: polygon,
      locationOverride: name
        ? {
            name: sanitizeTextInput(name),
            country: country ? sanitizeTextInput(country, 80) : undefined,
            countryCode,
            admin1: admin1 ? sanitizeTextInput(admin1, 100) : undefined,
          }
        : undefined,
    });

    return NextResponse.json(report, { status: 200 });
  } catch (error) {
    console.error('[api/analyze POST] Error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { error: 'Failed to analyze custom boundary.' },
      { status: 502 }
    );
  }
}
