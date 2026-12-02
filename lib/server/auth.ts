import 'server-only';
// Better Auth — users, sessions and accounts live in our own Postgres (tables in lib/server/db/schema.ts).
// Email + password. Session cookie is httpOnly; a signed cookie cache avoids a DB read on most requests.
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { getDb, schema } from './db';
import { deleteUserData } from './userData';

export const auth = betterAuth({
  appName: 'Thrivepal',
  database: drizzleAdapter(getDb(), { provider: 'pg', schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
  user: {
    deleteUser: {
      enabled: true,
      // Photos and voice notes live in Blob storage, not Postgres: remove them first.
      beforeDelete: async (user) => { await deleteUserData(user.id, { includeSettings: true }); },
    },
  },
  session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
  // Limits sign-in/sign-up attempts per IP (stored in Postgres so all instances share it). The e2e server turns it off.
  // Sign-in, sign-up and password changes are limited (password guessing). Checking who is signed in isn't: every
  // page load does it, and blocking it leaves a fast-browsing user with a blank screen.
  rateLimit: { enabled: process.env.THRIVEPAL_AUTH_RATE_LIMIT !== 'off', storage: 'database', window: 60, max: 30, customRules: { '/get-session': false } },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
