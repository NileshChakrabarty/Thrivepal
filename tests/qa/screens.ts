// Walks a person through every screen and state, calling `at(name)` on each — used by the accessibility,
// responsive, copy and visual passes so they all cover the same list.
import type { Page } from '@playwright/test';
import { v, tap, setup, ask, typeLikeAPerson, openExampleHome, signUpQA, finishFollowUps, openDeleteConfirm } from './qa';

export type At = (name: string) => Promise<void>;

export async function everyScreen(page: Page, at: At) {
  await signUpQA(page);
  await page.goto('/');
  await v(page, 'product-tiles').waitFor();
  await at('01 setup · product');
  await tap(v(page, 'pick-minoxidil-5'));
  await v(page, 'start-week').waitFor();
  await at('02 setup · when');
  await tap(v(page, 'start-week'));
  await v(page, 'typed-input').waitFor();
  await at('03 setup · bothering you');
  await v(page, 'typed-input').fill('Hair fall in the drain worries me');
  await tap(v(page, 'submit-text'));
  await v(page, 'take-photo').waitFor();
  await at('04 setup · photo');
  await tap(v(page, 'take-photo'));
  await v(page, 'guided-camera').waitFor();
  await page.waitForLoadState('networkidle');
  await at('05 camera modal');
  await page.keyboard.press('Escape'); // closes the camera, back to the photo step
  await page.waitForFunction(() => !document.querySelector('[data-testid="guided-camera"]'));
  if (await v(page, 'skip-photos').isEnabled().catch(() => false) && await v(page, 'skip-photos').isVisible().catch(() => false)) await v(page, 'skip-photos').click().catch(() => {});
  await v(page, 'home').waitFor();
  await at('06 home');
  // A photo is asked for only when it can change the answer: a pack problem (no first photo was taken here).
  await typeLikeAPerson(v(page, 'typed-input'), 'my bottle has turned yellow');
  await tap(v(page, 'submit-text'));
  await v(page, 'capture-intro').waitFor();
  await at('07 home · photo step');
  await finishFollowUps(page); // skip the photo, answer the smell/texture questions
  await v(page, 'answer-card').waitFor();
  await at('08 answer · pack');
  await tap(v(page, 'ask-again'));
  await tap(v(page, 'chip-side_effect'));
  await page.locator('[data-testid^="effect-"]:visible').first().waitFor();
  await at('09 home · which side effect');
  await tap(page.locator('[data-testid^="effect-"]:visible').first());
  await v(page, 'triggers-continue').waitFor();
  await at('10 home · anything else');
  await tap(v(page, 'triggers-continue'));
  await v(page, 'answer-card').waitFor();
  await tap(v(page, 'ask-again'));
  await typeLikeAPerson(v(page, 'typed-input'), 'I have chest pain');
  await tap(v(page, 'submit-text'));
  await v(page, 'safety-card').waitFor();
  await at('11 safety card');
  await page.goto('/answers');
  await v(page, 'past-answers').waitFor();
  await at('12 past answers');
  await page.goto('/photos');
  await v(page, 'my-photos').waitFor();
  await at('13 my photos (empty)');
  await page.goto('/decide?mode=refill');
  await v(page, 'refill-flow').waitFor();
  await at('14 refill');
  await page.goto('/decide?mode=stop');
  await v(page, 'stop-flow').waitFor();
  await at('15 stop · reasons');
  await tap(v(page, 'reason-side_effect'));
  await v(page, 'stop-path-side_effect').waitFor();
  await at('16 stop · side effect path');
  await page.goto('/privacy');
  await v(page, 'privacy').waitFor();
  await at('17 settings & privacy');
  await openDeleteConfirm(page);
  await at('18 delete confirm');
  await page.goto('/about');
  await v(page, 'about').waitFor();
  await at('19 about');
  await page.goto('/insights');
  await v(page, 'insights').waitFor();
  await page.locator('[data-testid="insights"] svg').first().waitFor().catch(() => {}); // charts drawn
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {}); // best effort: busy QA servers rarely go fully quiet
  await at('20 for Mosaic');
  await page.goto('/this-does-not-exist');
  await at('21 404');
  // Examples
  await page.goto('/privacy');
  await openDeleteConfirm(page);
  await tap(v(page, 'confirm-delete'));
  await page.waitForURL('/');
  await openExampleHome(page);
  await v(page, 'home').waitFor();
  await at('22 example home (Kabir)');
  await tap(v(page, 'submit-text'));
  await v(page, 'answer-card').waitFor();
  await at('23 example answer · normal (Kabir)');
  for (let i = 0; i < 2; i++) { const b = await v(page, 'example-banner').innerText(); await tap(v(page, 'try-another')); await page.waitForFunction((x) => document.querySelector('[data-testid="example-banner"]')?.textContent !== x, b); }
  await tap(v(page, 'submit-text'));
  await v(page, 'answer-card').waitFor();
  await at('24 example answer · doctor (Rohan)');
  await page.goto('/photos');
  await v(page, 'my-photos').waitFor();
  await page.waitForLoadState('networkidle');
  await at('25 my photos (Rohan)');
  await page.goto('/');
  await v(page, 'home').waitFor();
  await tap(v(page, 'submit-text'));
  await v(page, 'answer-card').waitFor();
  await tap(v(page, 'next-step'));
  await v(page, 'doctor-summary').waitFor();
  await at('26 doctor summary');
  await page.goto('/');
  await v(page, 'home').waitFor();
  const b = await v(page, 'example-banner').innerText(); await tap(v(page, 'try-another'));
  await page.waitForFunction((x) => document.querySelector('[data-testid="example-banner"]')?.textContent !== x, b);
  await tap(v(page, 'submit-text'));
  await v(page, 'answer-card').waitFor();
  await at('27 example answer · bottle (Dev)');
}

export { setup, ask };
