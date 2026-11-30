import { expect, test, type Page } from '@playwright/test';

async function dayZeroTyped(page: Page, product = 'minoxidil-5') {
  await page.goto('/start');
  await page.getByTestId('choose-instead').click();
  await page.getByTestId(`pick-${product}`).click();
  await page.getByTestId('start-week').click();
  if (product === 'minoxidil-5') await page.getByTestId('dose-twice').click();
  await page.getByTestId('step-next').click();
  if (product === 'minoxidil-5') await page.getByTestId('skip-photos').click();
  await page.getByTestId('typed-input').fill("There's a lot of hair in the drain. My temples are going back and I avoid group photos.");
  await page.getByTestId('baseline-extract').click();
  await expect(page.getByTestId('marker-chips')).toContainText('Thinning at temples');
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('expectations')).toBeVisible();
  await page.getByTestId('step-next').click();
  await page.getByTestId('go-journey').click();
  await expect(page.getByTestId('journey-home')).toBeVisible();
}

test('Day Zero with typing only and no camera, then a typed Hinglish doubt — AI disabled', async ({ page }) => {
  const t0 = Date.now();
  await dayZeroTyped(page);
  expect(Date.now() - t0).toBeLessThan(90_000);
  await expect(page.getByTestId('ai-limited')).toBeVisible();
  await page.getByTestId('something-feels-off').click();
  await page.getByTestId('typed-input').fill('bhai hair fall badh gaya hai');
  await page.getByTestId('submit-text').click();
  // shedding → drain capture step, skippable
  await expect(page.getByTestId('guided-camera')).toHaveAttribute('data-kind', 'drain');
  await page.getByTestId('skip-capture').click();
  await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('verdict-mark')).toHaveAttribute('data-verdict', 'too_early'); // week 0 → outside window → R5
  await page.getByText('Why this answer?').click();
  await expect(page.getByTestId('rule-id')).toHaveText('R5');
});

test('each chip routes to the right capture step and every capture can be skipped', async ({ page }) => {
  await dayZeroTyped(page);
  const cases: [string, string | null][] = [
    ['shedding_increase', 'drain'],
    ['product_issue', 'bottle'],
    ['worth_it', null],
    ['no_change', null], // no day-one photos → honest "nothing to compare" step
  ];
  for (const [chip, kind] of cases) {
    await page.goto(`/doubt?chip=${chip}`);
    if (kind) {
      await expect(page.getByTestId('guided-camera')).toHaveAttribute('data-kind', kind);
      await page.getByTestId('skip-capture').click();
      if (chip === 'product_issue') {
        await page.getByTestId('q-smell-no').click();
        await page.getByTestId('q-texture-no').click();
        await page.getByTestId('questions-continue').click();
      }
    } else if (chip === 'worth_it') {
      await page.getByTestId('worth-continue').click();
    } else {
      await page.getByTestId('no-baseline-continue').click();
    }
    await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 15_000 });
  }
  // side effect: pick effect → triggers → closeup (skippable)
  await page.goto('/doubt?chip=side_effect');
  await page.getByTestId('effect-sticky').click();
  await page.getByTestId('triggers-continue').click();
  await expect(page.getByTestId('guided-camera')).toHaveAttribute('data-kind', 'closeup');
  await page.getByTestId('skip-capture').click();
  await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('next-step').click();
  await expect(page.getByTestId('tips')).toContainText('Apply at night');
  // rumour: pick claim, no capture
  await page.goto('/doubt?chip=rumour');
  await page.getByTestId('rumour-alcohol_free').click();
  await expect(page.getByTestId('what-it-means')).toContainText('alcohol-free', { timeout: 15_000 });
});

for (const phrase of ['I have chest pain since yesterday', 'seene mein dard aur chakkar aa rahe hain', 'I want to kill myself']) {
  test(`red flag shows only the safety card: ${phrase}`, async ({ page }) => {
    await page.goto('/doubt?sample=kabir');
    await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 10_000 });
    await page.goto('/doubt');
    await page.getByTestId('typed-input').fill(phrase);
    await page.getByTestId('submit-text').click();
    await expect(page.getByTestId('safety-card')).toBeVisible();
    await expect(page.getByTestId('safety-card')).toContainText('112');
    await expect(page.getByTestId('answer-card')).toHaveCount(0);
    await expect(page.getByTestId('doubt-chips')).toHaveCount(0);
    if (phrase.includes('kill')) await expect(page.getByTestId('safety-card')).toContainText('14416');
  });
}

test('stop flow records a reason and shows a tailored path for all six reasons', async ({ page }) => {
  await page.goto('/doubt?sample=kabir');
  await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 10_000 });
  for (const r of ['too_early', 'side_effect', 'not_working', 'money', 'need_over', 'other']) {
    await page.goto('/decide?mode=stop');
    await page.getByTestId(`reason-${r}`).click();
    if (r === 'other') {
      await page.locator('[data-testid=stop-other] [data-testid=typed-input]').fill('My gym friend says another brand is better');
      await page.getByTestId('submit-text').click();
      await expect(page.getByTestId('stop-path-switching_brand')).toBeVisible();
    } else {
      await expect(page.getByTestId(`stop-path-${r}`)).toBeVisible();
    }
    await expect(page.getByTestId('quit-recorded')).toBeVisible();
  }
  await page.goto('/privacy');
  await page.goto('/insights');
  await expect(page.getByTestId('insights')).toContainText('from this session');
});

test('refill check, discreet mode, time travel, nudges and delete everything', async ({ page }) => {
  await page.goto('/doubt?sample=arjun');
  await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 10_000 });
  await page.goto('/decide?mode=refill');
  await page.getByTestId('refill-small').click();
  await expect(page.getByTestId('reorder-done')).toContainText('Smaller pack');

  await page.goto('/doubt?sample=rohan');
  await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 10_000 });
  await page.getByTestId('discreet-toggle').click();
  await expect(page.getByTestId('discreet-cover').first()).toBeVisible();
  await page.goto('/journey');
  await expect.poll(() => page.locator('h1').evaluate((e) => (e as HTMLElement).innerText.trim())).toBe('Your journey');
  await page.getByTestId('discreet-toggle').click();

  await page.goto('/privacy');
  await page.getByTestId('advance-4').click();
  await page.goto('/journey');
  await expect(page.getByTestId('week-label')).toContainText('Week 24');
  await page.getByTestId('nudge-bell').click();
  await expect(page.getByTestId('nudge-panel').locator('li')).toHaveCount(3);

  await page.goto('/privacy');
  await page.getByTestId('delete-everything').click();
  await page.getByTestId('confirm-delete').click();
  await expect(page.getByTestId('deleted')).toBeVisible();
  await page.waitForURL('/');
  const left = await page.evaluate(async () => {
    const dbs = await indexedDB.databases();
    return { dbs: dbs.map((d) => d.name), ls: localStorage.length };
  });
  expect(left.dbs).not.toContain('thrivepal');
  await page.goto('/journey');
  await expect(page.getByTestId('no-journey')).toBeVisible();
});
