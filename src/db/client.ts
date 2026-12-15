import { Pool, type PoolConfig, type QueryResult, type QueryResultRow } from 'pg';

declare global {
  var __aetherPgPool: Pool | undefined;
}

/**
 * Creates or returns a singleton PostgreSQL/PostGIS connection pool.
 * Returns null cleanly when DATABASE_URL is not configured so the app can
 * run in stateless/in-memory cache mode without crashing.
 */
export function getPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    return null;
  }

  if (!global.__aetherPgPool) {
    const config: PoolConfig = {
      connectionString,
      max: Number(process.env.PG_POOL_MAX ?? 20),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 3_000,
      ssl: process.env.PG_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    };

    global.__aetherPgPool = new Pool(config);
    global.__aetherPgPool.on('error', (err) => {
      console.error('[db] Unexpected idle client error:', err.message);
    });
  }

  return global.__aetherPgPool;
}

/**
 * Executes a parameterized SQL query safely. Returns null if no DB is configured
 * or if the database is temporarily unreachable (graceful degradation).
 */
export async function safeQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: readonly unknown[] = []
): Promise<QueryResult<T> | null> {
  const pool = getPool();
  if (!pool) return null;

  try {
    return await pool.query<T>(text, [...params]);
  } catch (error) {
    console.warn('[db] Query fallback triggered:', error instanceof Error ? error.message : String(error));
    return null;
  }
}

export async function checkDbHealth(): Promise<{ connected: boolean; postgisVersion?: string }> {
  const result = await safeQuery<{ version: string }>('SELECT PostGIS_Version() AS version');
  if (!result || result.rows.length === 0) {
    return { connected: false };
  }
  return {
    connected: true,
    postgisVersion: result.rows[0]?.version,
  };
}
