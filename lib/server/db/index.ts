import 'server-only';
// Postgres (Neon, provisioned through the Vercel Marketplace) via node-postgres + Drizzle.
// One pool per function instance; Fluid Compute shares it across concurrent requests.
// Lazy so `next build` works before DATABASE_URL exists.
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { attachDatabasePool } from '@vercel/functions';
import * as schema from './schema';

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const pool = new Pool({ connectionString: url, max: 5 });
  attachDatabasePool(pool);
  return drizzle(pool, { schema });
}

let _db: ReturnType<typeof create> | null = null;
export function getDb() {
  if (!_db) _db = create();
  return _db;
}
export { schema };
