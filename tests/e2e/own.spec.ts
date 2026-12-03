import { expect, test } from '@playwright/test';
import { setupTyped, signUp, tapUntil, v, gotoReady } from './helpers';

test('own setup in 4 screens with typing only, then a typed question — AI disabled', async ({ page }) => {
  await setupTyped(page);
  await expect(v(page, 'home-title')).toContainText('Week 0');
  await expect.poll(() => v(page, 'where-you-are').innerText()).toContain('Minoxidil');
  await expect(v(page, 'phase-line')).toContainText('Nothing shows yet'); // what's normal in weeks 0–2
  await expect(v(page, 'ai-limited')).toBeVisible();
  await v(page, 'typed-input').fill('my hair fall has increased a lot');
  await v(page, 'submit-text').click();
  // No first photo to compare with → straight to the answer (hairs are never counted from a photo)
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R5_/, { timeout: 15_000 });
  await expect(v(page, 'headline')).toHaveText('Too early to tell. Check again at week 4.');
  await expect(v(page, 'answer-card')).toContainText('There\'s a lot of hair in the drain.');
});

test('a photo is asked for only when it helps; every follow-up ends at an answer', async ({ page }) => {
  await setupTyped(page);
  // No change at week 0 → too early whatever a photo shows → straight to the answer
  await v(page, 'chip-no_change').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R6_/, { timeout: 15_000 });
  // Worth it → one question, then the answer
  await v(page, 'ask-again').click();
  await v(page, 'chip-worth_it').click();
  await v(page, 'worth-unsure').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R10_/, { timeout: 15_000 });
  // Side effect → which one → anything else → answer with tips (no camera for minoxidil)
  await v(page, 'ask-again').click();
  await v(page, 'chip-side_effect').click();
  await v(page, 'effect-sticky').click();
  await v(page, 'triggers-continue').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R9_side_effect_known/, { timeout: 15_000 });
  await expect(v(page, 'tips')).toContainText('Apply at night'); // tips are part of the answer, not behind a tap
  // Bottle → photo (skippable) → two quick questions → answer
  await v(page, 'ask-again').click();
  await v(page, 'typed-input').fill('my bottle has turned yellow');
  await v(page, 'submit-text').click();
  await expect(v(page, 'capture-intro')).toContainText('Take a photo of the bottle.');
  await v(page, 'skip-capture').click();
  await v(page, 'q-smell-no').click();
  await v(page, 'q-texture-no').click();
  await v(page, 'questions-continue').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R2_/, { timeout: 15_000 });
  // Rumour → what did you read → answer
  await v(page, 'ask-again').click();
  await v(page, 'typed-input').fill('I read something online about alcohol-free');
  await v(page, 'submit-text').click();
  await expect(v(page, 'what-it-means')).toContainText('alcohol-free', { timeout: 15_000 });
});

for (const phrase of ['I have chest pain since yesterday', 'seene mein dard aur chakkar aa rahe hain', 'I want to kill myself']) {
  test(`red flag shows only the safety card: ${phrase}`, async ({ page }) => {
    await setupTyped(page);
    await v(page, 'typed-input').fill(phrase);
    await v(page, 'submit-text').click();
    await expect(v(page, 'safety-card')).toBeVisible();
    await expect(v(page, 'safety-card')).toContainText(phrase.includes('kill') ? '14416' : '112');
    await expect(v(page, 'answer-card')).toHaveCount(0);
    await expect(v(page, 'home-chips')).toHaveCount(0);
  });
}

test('stop flow: all six reasons record and show their own path', async ({ page }) => {
  await setupTyped(page);
  for (const r of ['too_early', 'side_effect', 'not_working', 'money', 'need_over', 'other']) {
    await page.goto('/');
    await v(page, 'menu-button').click();
    await v(page, 'menu-stop').click();
    await v(page, `reason-${r}`).click();
    if (r === 'other') {
      await v(page, 'typed-input').fill('My gym friend says another brand is better');
      await v(page, 'submit-text').click();
      await expect(v(page, 'stop-path-switching_brand')).toBeVisible();
    } else {
      await expect(v(page, `stop-path-${r}`)).toBeVisible();
    }
  }
  const quits = await page.evaluate(() => new Promise<number>((res) => {
    const rq = indexedDB.open('thrivepal');
    rq.onsuccess = () => { const c = rq.result.transaction('quitEvents').objectStore('quitEvents').count(); c.onsuccess = () => res(c.result); };
  }));
  expect(quits).toBe(6);
});

test('menu, refill, discreet mode, time travel and delete everything', async ({ page }) => {
  await setupTyped(page, 't-booster');
  await v(page, 'menu-button').click();
  for (const id of ['menu-photos', 'menu-answers', 'menu-refill', 'menu-stop', 'menu-privacy', 'menu-about']) await expect(v(page, id)).toBeVisible();
  await v(page, 'menu-refill').click();
  await page.context().route('https://manmatters.com/**', (r) => r.fulfill({ body: 'Man Matters' })); // no real shop in tests
  await expect(v(page, 'refill-small')).toHaveAttribute('href', /manmatters\.com\/dp\//);
  await v(page, 'refill-small').click();
  await expect(v(page, 'reorder-done')).toContainText('Man Matters is open in a new tab');

  await gotoReady(page, '/privacy');
  await tapUntil(v(page, 'toggle-discreet'), 'aria-checked', 'true');
  await page.goto('/');
  await expect.poll(() => v(page, 'where-you-are').innerText()).toContain('Your treatment');
  await expect.poll(() => v(page, 'where-you-are').innerText()).not.toContain('Energy capsules');
  await gotoReady(page, '/privacy');
  await tapUntil(v(page, 'toggle-discreet'), 'aria-checked', 'false');
  await v(page, 'advance-4').click();
  await page.goto('/');
  await expect(v(page, 'home-title')).toContainText('Week 4');

  await gotoReady(page, '/privacy');
  await v(page, 'delete-everything').click();
  await v(page, 'confirm-delete').click();
  await expect(v(page, 'deleted')).toBeVisible({ timeout: 15_000 }); // waits for sign-in to load, then the server delete
  await page.waitForURL('/');
  // Still signed in: the account stays, its data is gone — on the server and on this device.
  await expect(v(page, 'product-tiles')).toBeVisible();
  const server = await (await page.request.get('/api/sync')).json();
  expect(Object.values(server.records as Record<string, unknown[]>).flat()).toHaveLength(0);
  const local = await page.evaluate(() => new Promise<number>((res) => {
    const rq = indexedDB.open('thrivepal');
    rq.onsuccess = () => { const db = rq.result; const names = ['journeys', 'answers', 'photos', 'quitEvents'].filter((n) => db.objectStoreNames.contains(n));
      if (!names.length) return res(0); const tx = db.transaction(names); let total = 0, left = names.length;
      for (const n of names) { const c = tx.objectStore(n).count(); c.onsuccess = () => { total += c.result; if (--left === 0) res(total); }; } };
  }));
  expect(local).toBe(0);
});

test('starting point: shown back on Home, labelled honestly by week, and addable later if skipped', async ({ page }) => {
  // Joined at about week 8 → "When you joined · week 8", never "your first day"
  await signUp(page);
  await page.goto('/');
  await v(page, 'concern-energy').click();
  await v(page, 'pick-t-booster').click();
  await v(page, 'start-1-3m').click();
  await v(page, 'typed-input').fill('I crash by 3 pm and skip the gym');
  await v(page, 'submit-text').click();
  await v(page, 'home').waitFor();
  await expect(v(page, 'starting-point')).toContainText('I crash by 3 pm and skip the gym');
  await expect(v(page, 'starting-point')).toContainText(/When you joined · week \d+/);
});

test('skipped the starting point → Home invites him to add it, and it sticks', async ({ page }) => {
  await signUp(page);
  await page.goto('/');
  await v(page, 'concern-energy').click();
  await v(page, 'pick-t-booster').click();
  await v(page, 'start-week').click();
  await v(page, 'skip-bother').click();
  await v(page, 'home').waitFor();
  await v(page, 'starting-input').fill('Always tired after lunch');
  await v(page, 'save-starting-point').click();
  await expect(v(page, 'starting-point')).toContainText('Always tired after lunch');
  await expect(v(page, 'starting-point')).toContainText('Your first day');
});
