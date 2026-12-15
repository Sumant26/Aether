import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getPool } from './client';

async function runMigration() {
  const pool = getPool();
  if (!pool) {
    console.error('DATABASE_URL is not set. Skipping PostGIS migration.');
    process.exit(1);
  }

  const schemaPath = path.resolve(process.cwd(), 'src/db/schema.sql');
  const sql = await readFile(schemaPath, 'utf-8');

  console.log('[migrate] Applying PostGIS schema from', schemaPath);
  await pool.query(sql);
  console.log('[migrate] Schema applied successfully.');
  await pool.end();
}

runMigration().catch((err) => {
  console.error('[migrate] Failed:', err);
  process.exit(1);
});
