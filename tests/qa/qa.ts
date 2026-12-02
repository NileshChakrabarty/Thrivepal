// Shared QA fixture: every test records console errors, page errors, failed requests and AI calls,
// and attaches them as evidence. Helpers act like a person: wait for visible + enabled, type with a delay.
import { test as base, expect, type Locator, type Page } from '@playwright/test';

export type Log = { console: string[]; pageErrors: string[]; failed: string[]; ai: string[]; dialogs: string[] };

export const test = base.extend<{ log: Log }>({
  log: [
    async ({ page }, use, info) => {
      const log: Log = { console: [], pageErrors: [], failed: [], ai: [], dialogs: [] };
      page.on('console', (m) => { if (m.type() === 'error') log.console.push(m.text().slice(0, 300)); });
      page.on('pageerror', (e) => log.pageErrors.push(String(e).slice(0, 300)));
      page.on('dialog', (d) => { log.dialogs.push(d.message()); d.dismiss().catch(() => {}); });
      page.on('requestfailed', (r) => { const f = r.failure()?.errorText ?? ''; if (!/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i.test(f)) log.failed.push(`${r.method()} ${r.url()} ${f}`); });
      page.on('response', (r) => { if (r.status() >= 400) log.failed.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
      page.on('request', (r) => { if (/\/api\/(ai|voice)\//.test(r.url())) log.ai.push(r.url().replace(/^https?:\/\/[^/]+/, '')); });
      await use(log);
      await info.attach('log.json', { body: JSON.stringify(log, null, 2), contentType: 'application/json' });
    },
    { auto: true },
  ],
});
export { expect };

/** Next.js keeps the previous page mounted but hidden, so always target the visible element. */
export const v = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`).first();

/** Click like a person: wait until visible, enabled and stable. */
export async function tap(l: Locator) {
  await l.waitFor({ state: 'visible' });
  await expect(l).toBeEnabled();
  await l.click();
}

export async function typeLikeAPerson(l: Locator, text: string) {
  await l.waitFor({ state: 'visible' });
  await l.click();
  await l.pressSequentially(text, { delay: 40 });
}

export const PRODUCTS = {
  hair: 'minoxidil-5',
  beard: 'beard-minoxidil',
  energy: 't-booster',
  dandruff: 'keto-shampoo',
} as const;
export const PHOTO_STEP = new Set(['minoxidil-5', 'beard-minoxidil', 'keto-shampoo']); // products a photo can help (scalp, beard)

/** Own setup through the UI. `bother` picks how step 3 is answered. Returns the number of screens seen. */
export async function setup(
  page: Page,
  product: string,
  opts: { when?: string; bother?: 'type' | 'chip' | 'skip' | 'voice'; photo?: 'skip' | 'upload' | 'take'; uploadFile?: string } = {},
) {
  let screens = 1;
  await signUpQA(page);
  await page.goto('/');
  await tap(v(page, `pick-${product}`));
  screens++;
  await tap(v(page, opts.when ?? 'start-week'));
  screens++;
  const bother = opts.bother ?? 'type';
  if (bother === 'type') {
    await typeLikeAPerson(v(page, 'typed-input'), 'Hair fall in the drain worries me');
    await tap(v(page, 'submit-text'));
  } else if (bother === 'chip') {
    await tap(v(page, 'bother').getByRole('button').filter({ hasNotText: /Tap to talk|Next/ }).nth(1));
    await tap(v(page, 'submit-text'));
  } else if (bother === 'skip') {
    await tap(v(page, 'skip-bother'));
  } else {
    await startRecording(page);
    await page.waitForFunction(() => /0:0[3-9]|0:[1-9]/.test(document.querySelector('[data-testid="bother"]')?.textContent ?? ''));
    await tap(v(page, 'record-stop'));
    await expect(v(page, 'submit-text')).toBeVisible({ timeout: 20_000 });
    await tap(v(page, 'submit-text'));
  }
  if (PHOTO_STEP.has(product)) {
    screens++;
    const photo = opts.photo ?? 'skip';
    if (photo === 'skip') await tap(v(page, 'skip-photos'));
    else {
      await tap(v(page, 'take-photo'));
      if (await v(page, 'camera-allow').isVisible().catch(() => false)) await tap(v(page, 'camera-allow'));
      if (photo === 'upload') await page.locator('[data-testid="file-input"]').first().setInputFiles(opts.uploadFile!);
      else await tap(v(page, 'shutter'));
    }
  }
  await v(page, 'home').waitFor({ timeout: 20_000 });
  return screens + 1; // + Home
}

/** Read every store of the app's IndexedDB as counts. */
export async function dbCounts(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => new Promise<Record<string, number>>((res) => {
    const rq = indexedDB.open('thrivepal');
    rq.onsuccess = () => {
      const db = rq.result; const out: Record<string, number> = {}; const names = [...db.objectStoreNames];
      if (!names.length) return res(out);
      const tx = db.transaction(names); let left = names.length;
      for (const n of names) { const c = tx.objectStore(n).count(); c.onsuccess = () => { out[n] = c.result; if (--left === 0) res(out); }; }
    };
    rq.onerror = () => res({});
  }));
}

/** Ask a question on Home by typing, then answer any follow-ups as "skip / no". Returns the rule id. */
export async function ask(page: Page, text: string) {
  await typeLikeAPerson(v(page, 'typed-input'), text);
  await tap(v(page, 'submit-text'));
  return finishFollowUps(page);
}

/** Tap to talk, accepting the one-line consent. Returns how many taps on "Allow microphone" it took (bug QA-03: 2). */
export async function startRecording(page: Page) {
  await tap(v(page, 'record-seal'));
  let allowTaps = 0;
  for (let i = 0; i < 3; i++) {
    const state = await Promise.race([
      v(page, 'mic-allow').waitFor({ timeout: 10_000 }).then(() => 'consent', () => 'none'),
      v(page, 'record-stop').waitFor({ timeout: 10_000 }).then(() => 'recording', () => 'none'),
    ]);
    if (state === 'recording') return allowTaps;
    if (state === 'consent') { await tap(v(page, 'mic-allow')); allowTaps++; }
  }
  await v(page, 'record-stop').waitFor({ timeout: 5_000 });
  return allowTaps;
}

export async function finishFollowUps(page: Page, steps: string[] = []) {
  for (let i = 0; i < 6; i++) {
    // Losers of the race never settle, so they can't raise unhandled errors.
    const w = (l: Locator, tag: string) => l.waitFor({ timeout: 25_000 }).then(() => tag, () => new Promise<string>(() => {}));
    const which = await Promise.race([
      w(v(page, 'answer-card'), 'answer'),
      w(v(page, 'safety-card'), 'safety'),
      w(v(page, 'skip-capture'), 'capture'),
      w(v(page, 'triggers-continue'), 'triggers'),
      w(v(page, 'questions-continue'), 'questions'),
      w(v(page, 'worth-unsure'), 'worth'),
      w(page.locator('[data-testid^="effect-"]:visible').first(), 'effect'),
      w(page.locator('[data-testid^="rumour-"]:visible').first(), 'rumour'),
      w(v(page, 'info-answer'), 'info'),
      new Promise<string>((_, rej) => setTimeout(() => rej(new Error('no follow-up or answer appeared in 25 s')), 25_000)),
    ]);
    if (which === 'answer') return (await v(page, 'answer-card').getAttribute('data-rule')) ?? '';
    if (which === 'safety') return 'SAFETY';
    if (which === 'info') return 'INFO'; // a how-to question answered from the product's guide
    steps.push(which);
    if (which === 'capture') { steps.push('capture:' + (await v(page, 'capture-intro').innerText().catch(() => ''))); await v(page, 'skip-capture').click({ timeout: 3_000 }).catch(() => { /* already moved on (photo taken) */ }); }
    if (which === 'triggers') await tap(v(page, 'triggers-continue'));
    if (which === 'worth') await tap(v(page, 'worth-unsure'));
    if (which === 'effect') await tap(page.locator('[data-testid^="effect-"]:visible').first());
    if (which === 'rumour') await tap(page.locator('[data-testid^="rumour-"]:visible').first());
    if (which === 'questions') {
      await tap(v(page, 'q-smell-no'));
      await tap(v(page, 'q-texture-no'));
      await tap(v(page, 'questions-continue'));
    }
  }
  throw new Error('no answer after follow-ups');
}

/** Filled (primary) buttons visible on the first screen (a long page may repeat its main action at the end): the big marigold/answer-tone pills, plus Tap to talk. */
export const primaryCount = (page: Page, firstScreen = false) =>
  page.evaluate((firstScreen) => [...document.querySelectorAll<HTMLElement>('[class*="min-h-[52px]"][class*="rounded-full"]:not([class*="bg-card"]), [data-testid="record-seal"]')]
    .filter((e) => e.offsetParent !== null && !e.className.includes('bg-card') && !e.closest('[hidden]') && (!firstScreen || e.getBoundingClientRect().top < window.innerHeight)).length, firstScreen);

/** "See how it works" → story → skip → "Explore Kabir's app" (the story sits in front of the example now). */
export async function openExampleHome(page: Page) {
  await tap(v(page, 'see-example'));
  await v(page, 'story-picker').waitFor();
  await tap(v(page, 'story-explore'));
  await v(page, 'home').waitFor();
}

/** A throwaway account for this test (e2e+…@example.com; removed by tests/e2e/teardown.ts). */
export async function signUpQA(page: Page) {
  const base = page.context() as unknown as { _options?: { baseURL?: string } };
  const email = `e2e+qa${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}@example.com`;
  const r = await page.request.post('/api/auth/sign-up/email', { data: { name: 'QA Person', email, password: 'test-password-123' }, headers: { origin: base._options?.baseURL ?? '' } });
  await page.request.post('/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: base._options?.baseURL ?? '' } });
  if (!r.ok()) throw new Error(`sign-up failed: ${r.status()}`);
}

/** Tap until the control shows the state (server-rendered controls ignore taps until hydrated). */
export async function tapUntil(l: Locator, attr: string, value: string) {
  await expect(async () => {
    if ((await l.getAttribute(attr)) !== value) await l.click();
    await expect(l).toHaveAttribute(attr, value, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
}

/** "Delete everything" → the confirm box. The first tap can land before the page is interactive, so retry. */
export async function openDeleteConfirm(page: Page) {
  await expect(async () => {
    if (await v(page, 'delete-everything').isVisible()) await v(page, 'delete-everything').click();
    await expect(v(page, 'confirm-delete')).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
}
