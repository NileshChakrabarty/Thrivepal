// Accounts (Clerk): sign up through Clerk's form, data saved to the server, sign in on another device, sign out,
// delete account. Form sign-ups use Clerk test addresses (…+clerk_test@example.com: the emailed code is 424242).
import { expect, test, type Page } from '@playwright/test';
import { setupClerkTestingToken } from '@clerk/testing/playwright';
import { acceptConsent, exampleHome, tapUntil, v, gotoReady } from './helpers';
import { createTestUser, signInPage } from '../clerk-users.mjs';

const newEmail = () => `e2e+${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}+clerk_test@example.com`;
const PASSWORD = `Tp-${Date.now().toString(36)}-e2e!`;

/** Clerk's sign-up form → the emailed code → what to call him → consent (if asked). Lands on product setup. */
async function signUpInForm(page: Page, email: string, o: { name?: string; avatar?: string; consent?: 'all' | 'none' } = {}) {
  await setupClerkTestingToken({ page });
  await page.goto('/sign-up');
  await page.locator('input[name="emailAddress"]:visible').fill(email);
  await page.locator('input[name="password"]:visible').fill(PASSWORD);
  const sent = codeSent(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await typeCode(page, sent);
  await v(page, 'profile').waitFor({ timeout: 20_000 });
  await v(page, 'name').fill(o.name ?? 'Asha Test');
  if (o.avatar) await v(page, `avatar-${o.avatar}`).click();
  await v(page, 'profile-continue').click();
  if (o.consent === 'none') return;
  await acceptConsent(page);
  await expect(v(page, 'product-tiles')).toBeVisible({ timeout: 15_000 });
}

/** Clerk's sign-in form: email → Continue → password → Continue. */
async function signInInForm(page: Page, email: string, password = PASSWORD) {
  await setupClerkTestingToken({ page });
  await page.goto('/sign-in');
  await page.locator('input[name="identifier"]:visible').fill(email);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const pw = page.locator('input[name="password"]:visible');
  if (!(await pw.isVisible({ timeout: 10_000 }).catch(() => false))) return; // no such account: Clerk says so here
  await pw.fill(password);
  const sent = codeSent(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // A browser Clerk hasn't seen before is asked for an emailed code too (test addresses: 424242).
  const code = page.locator('input[autocomplete="one-time-code"]:visible').first();
  const home = page.locator('[data-testid="home"]:visible, [data-testid="product-tiles"]:visible, [data-testid="consent"]:visible').first();
  await expect(code.or(home).or(clerkError(page))).toBeVisible({ timeout: 15_000 });
  if (await code.isVisible()) await typeCode(page, sent);
}

/** Resolves when Clerk has finished sending an emailed code (start waiting before the click that sends it). */
const codeSent = (page: Page) =>
  page.waitForResponse((r) => /\/prepare_(verification|first_factor|second_factor)/.test(r.url()) && r.ok(), { timeout: 30_000 }).catch(() => null);

/** Type Clerk's test code, only once the code has really been sent (typing earlier is refused). */
async function typeCode(page: Page, sent: Promise<unknown>) {
  await sent;
  await expect(page.getByRole('button', { name: /Resend/ })).toBeVisible({ timeout: 20_000 });
  await page.locator('input[autocomplete="one-time-code"]:visible').first().pressSequentially('424242');
}

/** The error Clerk shows under a field. */
const clerkError = (page: Page) => page.locator('.cl-formFieldErrorText:visible, .cl-alert:visible, [id$="-error-feedback"]:visible').first();

/** Wait until nothing is waiting to be sent to the server. */
const synced = (page: Page) => expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tp-outbox') || '[]').length), { timeout: 15_000 }).toBe(0);

test('signed out: Welcome with one primary action; examples need no account', async ({ page }) => {
  await page.goto('/');
  await expect(v(page, 'welcome')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Before you quit or switch, ask.');
  await exampleHome(page);
  await expect(v(page, 'example-banner')).toContainText('Kabir');
  await page.goto('/account');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount|\/sign-in\?next=\/account/); // account-only: straight to sign in
});

test('sign up → setup → ask → everything is saved to the account and comes back on another device', async ({ page, browser }) => {
  test.setTimeout(90_000);
  const email = newEmail();
  await signUpInForm(page, email);
  await v(page, 'pick-minoxidil-5').click();
  await v(page, 'start-2-4').click();
  await v(page, 'typed-input').fill('My temples are going back');
  await v(page, 'submit-text').click();
  await v(page, 'take-photo').click();
  await page.locator('[data-testid="file-input"]').first().setInputFiles({ name: 'scalp.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64') });
  await v(page, 'use-photo').click();
  await v(page, 'home').waitFor({ timeout: 15_000 });
  await v(page, 'chip-worth_it').click();
  await v(page, 'worth-unsure').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R10_/, { timeout: 15_000 });
  await synced(page);

  const server = await (await page.request.get('/api/sync')).json();
  expect(server.user.email).toBe(email);
  expect(server.records.journeys).toHaveLength(1);
  expect(server.records.answers).toHaveLength(1);
  expect(server.records.photos).toHaveLength(1);
  expect(server.media).toHaveLength(1);

  // Another device: a fresh browser with nothing stored.
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await signInInForm(p2, email);
  await expect(v(p2, 'home-title')).toContainText('Week 3', { timeout: 15_000 });
  await p2.goto('/answers');
  await expect(p2.locator('[data-testid="past-answer"]:visible')).toHaveCount(1);
  const photo = await p2.request.get(`/api/media/${server.media[0]}`);
  expect(photo.status()).toBe(200);
  await other.close();
});

test('settings follow the account', async ({ page, browser }) => {
  const user = await createTestUser({ name: 'Settings Person' });
  await signInPage(page, user);
  await acceptConsent(page);
  const email = user.email;
  await gotoReady(page, '/privacy');
  await tapUntil(page.getByRole('button', { name: 'Dark' }), 'aria-pressed', 'true');
  await tapUntil(v(page, 'toggle-discreet'), 'aria-checked', 'true');
  await expect.poll(async () => (await (await page.request.get('/api/sync')).json()).settings, { timeout: 10_000 }).toMatchObject({ theme: 'night', discreet: true });
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await signInPage(p2, user);
  await v(p2, 'product-tiles').waitFor({ timeout: 15_000 });
  expect(await p2.evaluate(() => JSON.parse(localStorage.getItem('tp-settings') || '{}'))).toMatchObject({ theme: 'night', discreet: true });
  await other.close();
});

test('sign out clears this device; signing back in restores it', async ({ page }) => {
  const user = await createTestUser({ name: 'Back Again' });
  await signInPage(page, user);
  await acceptConsent(page);
  const email = user.email;
  await v(page, 'pick-t-booster').click();
  await v(page, 'start-week').click();
  await v(page, 'skip-bother').click();
  await v(page, 'home').waitFor();
  await synced(page);
  await page.goto('/account');
  await expect(v(page, 'account-email')).toHaveText(email);
  await v(page, 'sign-out').click();
  await expect(v(page, 'welcome')).toBeVisible({ timeout: 15_000 });
  const left = await page.evaluate(() => new Promise<number>((res) => {
    const rq = indexedDB.open('thrivepal');
    rq.onsuccess = () => { const db = rq.result; if (!db.objectStoreNames.contains('journeys')) return res(0); const c = db.transaction('journeys').objectStore('journeys').count(); c.onsuccess = () => res(c.result); };
  }));
  expect(left).toBe(0);
  await signInInForm(page, email, user.password);
  await expect(v(page, 'home-title')).toContainText('Week 0', { timeout: 15_000 });
});

test('wrong password and a taken email get plain messages', async ({ page }) => {
  const email = newEmail();
  await signUpInForm(page, email);
  await page.goto('/account');
  await v(page, 'sign-out').click();
  await v(page, 'welcome').waitFor();
  await signInInForm(page, email, 'not-the-password');
  await expect(clerkError(page)).toContainText(/password is incorrect/i, { timeout: 15_000 });
  await page.goto('/sign-up');
  await page.locator('input[name="emailAddress"]:visible').fill(email);
  await page.locator('input[name="password"]:visible').fill(PASSWORD);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(clerkError(page)).toContainText(/taken/i, { timeout: 15_000 });
});

test('delete account removes the account and its data', async ({ page }) => {
  const user = await createTestUser({ name: 'Leaving' });
  await signInPage(page, user);
  await acceptConsent(page);
  const email = user.email;
  await page.goto('/account');
  await v(page, 'delete-account').click();
  await v(page, 'confirm-delete-account').click();
  await expect(v(page, 'welcome')).toBeVisible({ timeout: 15_000 });
  await signInInForm(page, email);
  await expect(clerkError(page)).toContainText(/couldn.t find your account/i, { timeout: 15_000 });
});

test('avatar: chosen at sign-up, shown as his picture, and changeable on Your account', async ({ page }) => {
  await signUpInForm(page, newEmail(), { name: 'Avatar Person', avatar: 'rocket' });
  await expect(v(page, 'top-account').locator('[data-avatar]')).toHaveAttribute('data-avatar', 'rocket', { timeout: 15_000 });
  await page.goto('/account');
  await v(page, 'avatar-moon').click();
  await expect(v(page, 'avatar-saved')).toContainText('Avatar updated');
  await page.reload();
  await expect(v(page, 'account-avatar').locator('[data-avatar]').first()).toHaveAttribute('data-avatar', 'moon');
});

test('consent: asked once after sign-up, nothing optional pre-ticked, honoured, and changeable in Settings', async ({ page }) => {
  test.setTimeout(60_000);
  await signUpInForm(page, newEmail(), { name: 'Consent Person', consent: 'none' });
  await v(page, 'consent').waitFor({ timeout: 15_000 });
  for (const k of ['photos', 'voice', 'reminders', 'compare']) await expect(v(page, `consent-${k}`)).toHaveAttribute('aria-checked', 'false');
  // Agree to the core only: no photos, no voice.
  await v(page, 'consent-agree').click();
  await expect(v(page, 'consent')).toBeHidden();
  // Setup: typing only (no mic), and the photo step is skipped.
  await v(page, 'pick-minoxidil-5').click();
  await v(page, 'start-week').click();
  await expect(v(page, 'typed-input')).toBeVisible();
  await expect(page.locator('[data-testid="record-seal"]:visible')).toHaveCount(0);
  await v(page, 'typed-input').fill("Lots of hair in the drain. Temples going back.");
  await v(page, 'submit-text').click();
  await v(page, 'home').waitFor();
  await expect(page.locator('[data-testid="photo-ask"]')).toHaveCount(0);
  // Not asked again on reload, and the choice can be changed in Settings & privacy.
  await page.reload();
  await v(page, 'home').waitFor();
  await expect(page.locator('[data-testid="consent"]')).toHaveCount(0);
  await gotoReady(page, '/privacy');
  await expect(v(page, 'privacy-consent-photos')).toHaveAttribute('aria-checked', 'false');
  await tapUntil(v(page, 'privacy-consent-photos'), 'aria-checked', 'true');
  await gotoReady(page, '/');
  await expect(v(page, 'photo-ask')).toBeVisible({ timeout: 10_000 });
});

test('consent: "I don’t agree" signs out and keeps nothing', async ({ page }) => {
  await signUpInForm(page, newEmail(), { name: 'No Thanks', consent: 'none' });
  await v(page, 'consent').waitFor({ timeout: 15_000 });
  await v(page, 'consent-decline').click();
  await expect(v(page, 'welcome')).toBeVisible({ timeout: 15_000 });
});

test('an account from before Clerk: signing in with the same email brings his treatment across', async ({ page }) => {
  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const email = `e2e+old${Date.now().toString(36)}@example.com`;
  const oldId = `old${Date.now().toString(36)}`; // pre-Clerk ids don't start with "user_"
  try {
    await pool.query(`insert into "user" (id, name, email, email_verified) values ($1, 'Old Member', $2, true)`, [oldId, email]);
    await pool.query(`insert into journeys (id, user_id, product_id, start_date, data) values ('j_old', $1, 't-booster', $2, $3)`,
      [oldId, new Date(Date.now() - 20 * 86_400_000).toISOString().slice(0, 10), JSON.stringify({ id: 'j_old', skuId: '2024396', productId: 't-booster', startDate: new Date(Date.now() - 20 * 86_400_000).toISOString().slice(0, 10), baseline: { photos: [], markers: [], transcript: '' }, isSample: false, nudgesOn: false, packDays: 30, createdAt: new Date().toISOString() })]);
    const user = await createTestUser({ name: 'Old Member', tag: 'old', email });
    await signInPage(page, user);
    const server = await (await page.request.get('/api/sync')).json();
    expect(server.user.email).toBe(email);
    expect(server.records.journeys.map((j: { id: string }) => j.id)).toEqual(['j_old']);
    const left = await pool.query(`select count(*)::int as n from "user" where id = $1`, [oldId]);
    expect(left.rows[0].n).toBe(0); // the old row (and its old password) is gone
  } finally {
    await pool.query(`delete from "user" where id = $1`, [oldId]);
    await pool.end();
  }
});
