import { type NextRequest, NextResponse } from 'next/server';
import { spatialRepository } from '@/db/repository';
import { apiRateLimiter } from '@/lib/security/rateLimit';
import { getClientIdentifier, sanitizeTextInput } from '@/lib/security/sanitize';
import { watchlistCreateSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
  const items = await spatialRepository.listWatchlist();
  return NextResponse.json({ items }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const rate = apiRateLimiter.check(`watchlist:${getClientIdentifier(request.headers)}`);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = watchlistCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid watchlist entry', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { name, displayName, countryCode, lat, lon, alertThresholdAqi, lastUsAqi } = parsed.data;
  const id = `wl_${lat.toFixed(3)}_${lon.toFixed(3)}`;

  const saved = await spatialRepository.addWatchlistEntry({
    id,
    name: sanitizeTextInput(name),
    displayName: sanitizeTextInput(displayName, 200),
    countryCode,
    lat,
    lon,
    alertThresholdAqi,
    lastUsAqi,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ item: saved }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const id = sanitizeTextInput(request.nextUrl.searchParams.get('id') ?? '', 80);
  if (!id) {
    return NextResponse.json({ error: 'Missing watchlist id' }, { status: 400 });
  }
  await spatialRepository.removeWatchlistEntry(id);
  return NextResponse.json({ ok: true }, { status: 200 });
}
