import { NextResponse } from 'next/server';
import { checkDbHealth } from '@/db/client';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await checkDbHealth();

  return NextResponse.json(
    {
      status: 'ok',
      service: 'aether-aqi',
      timestamp: new Date().toISOString(),
      database: db.connected
        ? { status: 'connected', postgisVersion: db.postgisVersion }
        : { status: 'stateless-fallback', note: 'Set DATABASE_URL to enable PostGIS persistence' },
    },
    { status: 200 }
  );
}
