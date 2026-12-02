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
  // "Continue with Google" — only when the OAuth client is configured. It asks only for name and email (no
  // sensitive scopes, so the app needs no Google review and no test-user list). Reminders use a pre-filled
  // Google Calendar link instead of Calendar access.
  socialProviders: googleConfigured()
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!.trim(), clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(), prompt: 'select_account' } }
    : {},
  // Google sign-in with the same email joins the same account.
  account: { accountLinking: { enabled: true, trustedProviders: ['google'] } },
  user: {
    deleteUser: {
      enabled: true,
      // Photos and voice notes live in Blob storage, not Postgres: remove them first.
      beforeDelete: async (user) => { await deleteUserData(user.id, { includeSettings: true }); },
    },
  },
  // Sessions end after 12 hours without activity (renewed at most every 15 minutes while he uses it); the
  // browser also signs him out after 30 idle minutes (components/layout/SessionGuard). Cookie: httpOnly, SameSite=Lax,
  // Secure in production (Better Auth defaults).
  session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 15, cookieCache: { enabled: true, maxAge: 5 * 60 } },
  // Limits sign-in/sign-up attempts per IP (stored in Postgres so all instances share it). The e2e server turns it off.
  // Sign-in, sign-up and password changes are limited (password guessing). Checking who is signed in isn't: every
  // page load does it, and blocking it leaves a fast-browsing user with a blank screen.
  rateLimit: { enabled: process.env.THRIVEPAL_AUTH_RATE_LIMIT !== 'off', storage: 'database', window: 60, max: 30, customRules: { '/get-session': false } },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;

export function googleConfigured() {
  return !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
}
