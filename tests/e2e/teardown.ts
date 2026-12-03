// Deletes the accounts the tests created (e2e+…@example.com): their files, their rows in our database, and their
// Clerk logins. The database is shared with production, so this runs after every e2e run.
import { Pool } from 'pg';
import { del } from '@vercel/blob';
import { deleteTestUsers, loadEnv } from '../clerk-users.mjs';

export default async function teardown() {
  loadEnv();
  if (process.env.DATABASE_URL) {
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
  if (process.env.CLERK_SECRET_KEY) console.log(`teardown: removed ${await deleteTestUsers()} Clerk test users`);
}
