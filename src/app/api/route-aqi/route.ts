import { type NextRequest, NextResponse } from 'next/server';
import { planCleanestCommuteRoutes } from '@/lib/geo/cleanRoutePlanner';
import { apiRateLimiter } from '@/lib/security/rateLimit';
import { getClientIdentifier } from '@/lib/security/sanitize';
import { cleanRouteSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const rate = apiRateLimiter.check(`route-aqi:${getClientIdentifier(request.headers)}`);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = cleanRouteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid route parameters', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const routes = await planCleanestCommuteRoutes(parsed.data);
  return NextResponse.json({ routes }, { status: 200 });
}
