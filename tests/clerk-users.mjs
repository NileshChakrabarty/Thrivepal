// Test accounts, made and removed through Clerk's Backend API (the Clerk instance is in development mode).
// Every test address is e2e+…@example.com, so teardown can find and delete them all.
//   createTestUser()            → a Clerk user with a name and avatar already set (no profile step)
//   signInPage(page, user)      → signs the browser in as that user (Clerk's testing helper, no forms)
//   bearer(user)                → an Authorization header for API-only checks (no browser)
//   deleteTestUsers()           → removes every e2e+…@example.com user from Clerk
import { readFileSync } from 'node:fs';
import { clerk, clerkSetup } from '@clerk/testing/playwright';

export const TEST_EMAIL_RE = /^e2e\+.*@example\.com$/;

/** Read .env.local into process.env (keys already set win). */
export function loadEnv() {
  try {
    for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
      const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
    }
  } catch {}
  process.env.CLERK_PUBLISHABLE_KEY ??= process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
}

let setupDone = false;
/** Fetch a Clerk testing token once per process (lets automated browsers past Clerk's bot checks). */
export async function clerkReady() {
  loadEnv();
  if (setupDone || process.env.CLERK_TESTING_TOKEN) { setupDone = true; return; }
  await clerkSetup();
  setupDone = true;
}

/** @param {string} path @param {RequestInit} [init] */
async function api(path, init = {}) {
  loadEnv();
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(`https://api.clerk.com/v1${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`, 'content-type': 'application/json' },
    });
    if (r.status === 429 && attempt < 5) { await new Promise((res) => setTimeout(res, 1000 * (attempt + 1))); continue; }
    if (!r.ok) throw new Error(`Clerk ${init.method ?? 'GET'} ${path}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.json();
  }
}

/**
 * A fresh Clerk user with a name and avatar (so the app goes straight to consent / setup).
 * @param {{ name?: string, avatar?: string, tag?: string, email?: string }} [o]
 * @returns {Promise<{ id: string, email: string, password: string, name: string }>}
 */
export async function createTestUser({ name = 'Test Person', avatar = 'avatar:mountain', tag = '', email: given } = {}) {
  const email = given ?? `e2e+${tag}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}@example.com`;
  const password = `Tp-${Math.random().toString(36).slice(2)}-e2e!`;
  const body = JSON.stringify({ email_address: [email], password, skip_password_checks: true, unsafe_metadata: { name, avatar } });
  let u;
  try {
    u = await api('/users', { method: 'POST', body });
  } catch (e) {
    // Clerk's development instance holds at most 100 users: clear out test users from earlier runs or long-finished
    // tests (older than 3 minutes, so none still in use), then try once more.
    if (!/user quota exceeded/.test(String(e))) throw e;
    await deleteTestUsers({ olderThanMs: 3 * 60_000 });
    u = await api('/users', { method: 'POST', body });
  }
  created.push(u.id);
  return { id: u.id, email, password, name };
}

/** Users this process made and hasn't deleted yet. */
const created = [];

/** Delete the test users this process made (call after each test; teardown catches anything left). */
export async function deleteCreatedUsers() {
  for (const id of created.splice(0)) await api(`/users/${id}`, { method: 'DELETE' }).catch(() => {});
}

/**
 * Sign the browser in as this user. Opens `start` first if the page hasn't loaded the app yet.
 * @param {import('@playwright/test').Page} page
 * @param {{ id: string }} user
 * @param {string} [start] URL or path to open first (default '/')
 */
export async function signInPage(page, user, start = '/') {
  await clerkReady();
  if (page.url() === 'about:blank') await page.goto(start, { waitUntil: 'commit', timeout: 90_000 }); // Clerk loading is waited for below
  // Already signed in (as someone else, or a second sign-in in the same test): sign out first.
  await clerk.loaded({ page });
  if (await page.evaluate(() => !!(/** @type {any} */ (window)).Clerk?.user)) await page.evaluate(() => (/** @type {any} */ (window)).Clerk.signOut());
  const t = await api('/sign_in_tokens', { method: 'POST', body: JSON.stringify({ user_id: user.id, expires_in_seconds: 300 }) });
  await clerk.signIn({ page, signInParams: { strategy: 'ticket', ticket: t.token } });
  await page.waitForFunction(() => !!(/** @type {any} */ (window)).Clerk?.user);
}

/**
 * Headers that sign an API request in as this user (a short-lived session token, about a minute).
 * @param {{ id: string }} user
 */
export async function bearer(user) {
  const s = await api('/sessions', { method: 'POST', body: JSON.stringify({ user_id: user.id }) });
  const t = await api(`/sessions/${s.id}/tokens`, { method: 'POST' });
  return { authorization: `Bearer ${t.jwt}` };
}

/** Delete one user from Clerk. @param {{ id: string }} user */
export const deleteTestUser = (user) => api(`/users/${user.id}`, { method: 'DELETE' });

/** Delete e2e+…@example.com users from Clerk (all, or only those older than `olderThanMs`). Returns how many. */
export async function deleteTestUsers({ olderThanMs = 0 } = {}) {
  let n = 0;
  for (;;) {
    const list = await api(`/users?query=${encodeURIComponent('e2e+')}&limit=100`);
    const mine = list.filter((/** @type {any} */ u) => u.created_at < Date.now() - olderThanMs && u.email_addresses.some((/** @type {any} */ e) => TEST_EMAIL_RE.test(e.email_address)));
    if (!mine.length) return n;
    for (const u of mine) { await api(`/users/${u.id}`, { method: 'DELETE' }); n++; }
  }
}
