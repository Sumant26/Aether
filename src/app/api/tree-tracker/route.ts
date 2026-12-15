import { type NextRequest, NextResponse } from 'next/server';
import { spatialRepository } from '@/db/repository';
import { apiRateLimiter } from '@/lib/security/rateLimit';
import { getClientIdentifier, sanitizeTextInput } from '@/lib/security/sanitize';
import { treePlantingCreateSchema, treePlantingPatchSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const lat = sp.get('lat') ? Number(sp.get('lat')) : undefined;
  const lon = sp.get('lon') ? Number(sp.get('lon')) : undefined;

  const items = await spatialRepository.listTreePlantings(
    lat != null && Number.isFinite(lat) ? lat : undefined,
    lon != null && Number.isFinite(lon) ? lon : undefined
  );
  return NextResponse.json({ items }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const rate = apiRateLimiter.check(`trees:${getClientIdentifier(request.headers)}`);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = treePlantingCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid tree planting log', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const id = `tree_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const saved = await spatialRepository.addTreePlanting({
    id,
    locationName: sanitizeTextInput(parsed.data.locationName),
    speciesName: sanitizeTextInput(parsed.data.speciesName),
    treeCount: parsed.data.treeCount,
    survivalPercent: parsed.data.survivalPercent,
    plantedBy: sanitizeTextInput(parsed.data.plantedBy, 80),
    notes: parsed.data.notes ? sanitizeTextInput(parsed.data.notes, 240) : undefined,
    lat: parsed.data.lat,
    lon: parsed.data.lon,
    plantedAt: nowIso,
    lastCheckedAt: nowIso,
  });

  return NextResponse.json({ item: saved }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = treePlantingPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid survival update' }, { status: 400 });
  }

  const updated = await spatialRepository.updateTreeSurvival(
    parsed.data.id,
    parsed.data.survivalPercent
  );
  if (!updated) {
    return NextResponse.json({ error: 'Planting record not found' }, { status: 404 });
  }
  return NextResponse.json({ item: updated }, { status: 200 });
}
