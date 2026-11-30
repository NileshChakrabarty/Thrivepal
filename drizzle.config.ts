import { defineConfig } from 'drizzle-kit';

// Migrations use the direct (unpooled) connection. Run with env loaded:
//   npm run db:generate   — write a new SQL migration from lib/server/db/schema.ts
//   npm run db:migrate    — apply pending migrations to the database in .env.local
export default defineConfig({
  schema: './lib/server/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? '' },
  strict: true,
});
