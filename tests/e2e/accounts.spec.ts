// Accounts: sign up, data saved to the server, sign in on another device, sign out, delete account.
import { expect, test, type Page } from '@playwright/test';
import { TEST_EMAIL_DOMAIN, TEST_EMAIL_PREFIX, acceptConsent, exampleHome, tapUntil, v, gotoReady } from './helpers';

const newEmail = () => `${TEST_EMAIL_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}${TEST_EMAIL_DOMAIN}`;
const PASSWORD = 'test-password-123';

async function signUpInForm(page: Page, email: string) {
  await page.goto('/');
  await v(page, 'welcome-sign-up').click();
  await v(page, 'name').fill('Asha Test');
  await v(page, 'email').fill(email);
  await v(page, 'password').fill(PASSWORD);
  await v(page, 'agree').check();
  await v(page, 'sign-up-submit').click();
  await acceptConsent(page);
  await expect(v(page, 'product-tiles')).toBeVisible({ timeout: 15_000 });
}

async function signInInForm(page: Page, email: string, password = PASSWORD) {
  await page.goto('/sign-in');
  await v(page, 'email').fill(email);
  await v(page, 'password').fill(password);
  await v(page, 'sign-in-submit').click();
}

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
  if (await v(page, 'camera-allow').isVisible().catch(() => false)) await v(page, 'camera-allow').click();
  await page.locator('[data-testid="file-input"]').first().setInputFiles({ name: 'scalp.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64') });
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
  const email = newEmail();
  await signUpInForm(page, email);
  await gotoReady(page, '/privacy');
  await tapUntil(page.getByRole('button', { name: 'Dark' }), 'aria-pressed', 'true');
  await tapUntil(v(page, 'toggle-discreet'), 'aria-checked', 'true');
  await expect.poll(async () => (await (await page.request.get('/api/sync')).json()).settings, { timeout: 10_000 }).toMatchObject({ theme: 'night', discreet: true });
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await signInInForm(p2, email);
  await v(p2, 'product-tiles').waitFor({ timeout: 15_000 });
  expect(await p2.evaluate(() => JSON.parse(localStorage.getItem('tp-settings') || '{}'))).toMatchObject({ theme: 'night', discreet: true });
  await other.close();
});

test('sign out clears this device; signing back in restores it', async ({ page }) => {
  const email = newEmail();
  await signUpInForm(page, email);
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
  await signInInForm(page, email);
  await expect(v(page, 'home-title')).toContainText('Week 0', { timeout: 15_000 });
});

test('wrong password and a taken email get plain messages', async ({ page }) => {
  const email = newEmail();
  await signUpInForm(page, email);
  await page.goto('/account');
  await v(page, 'sign-out').click();
  await v(page, 'welcome').waitFor();
  await signInInForm(page, email, 'not-the-password');
  await expect(v(page, 'auth-error')).toHaveText('That email and password don’t match.');
  await page.goto('/sign-up');
  await v(page, 'name').fill('Someone');
  await v(page, 'email').fill(email);
  await v(page, 'password').fill(PASSWORD);
  await v(page, 'agree').check();
  await v(page, 'sign-up-submit').click();
  await expect(v(page, 'auth-error')).toContainText('already has an account');
});

test('delete account removes the account and its data', async ({ page }) => {
  const email = newEmail();
  await signUpInForm(page, email);
  await page.goto('/account');
  await v(page, 'delete-account').click();
  await v(page, 'confirm-delete-account').click();
  await expect(v(page, 'welcome')).toBeVisible({ timeout: 15_000 });
  await signInInForm(page, email);
  await expect(v(page, 'auth-error')).toBeVisible();
});

test('avatar: chosen at sign-up, shown as his picture, and changeable on Your account', async ({ page }) => {
  const email = newEmail();
  await page.goto('/sign-up');
  await v(page, 'name').fill('Avatar Person');
  await v(page, 'avatar-rocket').click();
  await v(page, 'email').fill(email);
  await v(page, 'password').fill(PASSWORD);
  await v(page, 'agree').check();
  await v(page, 'sign-up-submit').click();
  await acceptConsent(page);
  await expect(v(page, 'top-account').locator('[data-avatar]')).toHaveAttribute('data-avatar', 'rocket', { timeout: 15_000 });
  await page.goto('/account');
  await v(page, 'avatar-moon').click();
  await expect(v(page, 'avatar-saved')).toContainText('Avatar updated');
  await page.reload();
  await expect(v(page, 'account-avatar').locator('[data-avatar]').first()).toHaveAttribute('data-avatar', 'moon');
});

test('consent: asked once after sign-up, nothing optional pre-ticked, honoured, and changeable in Settings', async ({ page }) => {
  test.setTimeout(60_000);
  const email = newEmail();
  await page.goto('/sign-up');
  await v(page, 'name').fill('Consent Person');
  await v(page, 'email').fill(email);
  await v(page, 'password').fill(PASSWORD);
  await v(page, 'agree').check();
  await v(page, 'sign-up-submit').click();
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
  await page.goto('/sign-up');
  await v(page, 'name').fill('No Thanks');
  await v(page, 'email').fill(newEmail());
  await v(page, 'password').fill(PASSWORD);
  await v(page, 'agree').check();
  await v(page, 'sign-up-submit').click();
  await v(page, 'consent').waitFor({ timeout: 15_000 });
  await v(page, 'consent-decline').click();
  await expect(v(page, 'welcome')).toBeVisible({ timeout: 15_000 });
});
