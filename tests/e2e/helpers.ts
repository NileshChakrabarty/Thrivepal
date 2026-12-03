import { expect, type Locator, type Page } from '@playwright/test';
import { createTestUser, signInPage } from '../clerk-users.mjs';

/** Next.js keeps the previous page mounted but hidden, so always target the visible element. */
export const v = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`).first();

/** Open an example from first launch and land on its Home with the question chosen. */
export async function openExample(page: Page, name: 'kabir' | 'arjun' | 'rohan' | 'dev') {
  const order = ['kabir', 'arjun', 'rohan', 'dev'];
  await page.goto('/');
  await exampleHome(page);
  for (let i = 0; i < order.indexOf(name); i++) {
    const before = await v(page, 'example-banner').innerText();
    await v(page, 'try-another').click();
    await page.waitForFunction((b) => document.querySelector('[data-testid="example-banner"]')?.textContent !== b, before);
  }
}

export const TEST_EMAIL_PREFIX = 'e2e+';
export const TEST_EMAIL_DOMAIN = '@example.com';

/** A fresh account for this test, made in Clerk with a name and avatar, and signed in on this page (deleted by
 *  tests/e2e/teardown.ts). He has agreed to everything (tests of the consent step itself sign up through the page). */
export async function signUp(page: Page, name = 'Test Person') {
  const user = await createTestUser({ name });
  await signInPage(page, user);
  const consent = { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true };
  const c = await page.request.post('/api/sync', { data: { changes: [], settings: { consent } } });
  if (!c.ok()) throw new Error(`consent failed: ${c.status()}`);
  return user;
}

/** Own setup with typing only (no camera, no mic). Signs up first. */
export async function setupTyped(page: Page, product = 'minoxidil-5') {
  await signUp(page);
  await page.goto('/');
  await v(page, `pick-${product}`).click();
  await v(page, 'start-week').click();
  await v(page, 'typed-input').fill("There's a lot of hair in the drain. My temples are going back.");
  await v(page, 'submit-text').click();
  // Hair, beard and scalp products ask for a starting photo; skip it here (typing-only setup).
  await expect(v(page, 'skip-photos').or(v(page, 'home'))).toBeVisible();
  if (await v(page, 'skip-photos').isVisible()) await v(page, 'skip-photos').click();
  await v(page, 'home').waitFor();
}

/** Tap a control until it shows the expected state. Pages are server-rendered, so a tap in the first few hundred
 *  milliseconds can land before React has attached its handlers. */
export async function tapUntil(l: Locator, attr: string, value: string) {
  await expect(async () => {
    if ((await l.getAttribute(attr)) !== value) await l.click();
    await expect(l).toHaveAttribute(attr, value, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
}

/** "See how it works" → the story → skip to the end → "Explore Kabir's app": Kabir's Home with the example bar. */
export async function exampleHome(page: Page) {
  await v(page, 'see-example').click();
  await v(page, 'story-picker').waitFor();
  await v(page, 'story-explore').click(); // "Skip the story and look around" → Kabir's app
  await v(page, 'home').waitFor();
}

/** Navigate and wait until the page is interactive (React has attached its handlers). */
export async function gotoReady(page: Page, path: string) {
  await page.goto(path);
  await page.locator('html[data-ready="1"]').waitFor({ state: 'attached' });
}

/** The consent step after signing up in the page: turn everything on and agree. */
export async function acceptConsent(page: Page) {
  await v(page, 'consent').waitFor({ timeout: 15_000 });
  await tapUntil(v(page, 'consent-photos'), 'aria-checked', 'true');
  for (const k of ['voice', 'reminders', 'compare']) await v(page, `consent-${k}`).click();
  await v(page, 'consent-agree').click();
  await expect(v(page, 'consent')).toBeHidden();
}
