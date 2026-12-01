// Deletes only test-created accounts and files (e2e+…@example.com).
// Both Playwright configs run this cleanup because their Neon database may be shared.
import { readFileSync } from 'node:fs';
import { Pool } from 'pg';
import { del } from '@vercel/blob';

function loadEnv() {
  for (const file of ['.env.development.local', '.env.local']) {
    try {
      for (const line of readFileSync(file, 'utf8').split('\n')) {
        const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
      }
    } catch {}
  }
}

export default async function teardown() {
  loadEnv();
  if (!process.env.DATABASE_URL) return;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const where = `"user_id" in (select id from "user" where email like 'e2e+%@example.com')`;
    const { rows } = await pool.query(`select pathname from media where ${where}`);
    if (rows.length && process.env.BLOB_READ_WRITE_TOKEN) await del(rows.map((r) => r.pathname));
    const r = await pool.query(`delete from "user" where email like 'e2e+%@example.com'`);
    console.log(`teardown: removed ${r.rowCount} test accounts and ${rows.length} files`);
  } finally {
    await pool.end();
  }
}
