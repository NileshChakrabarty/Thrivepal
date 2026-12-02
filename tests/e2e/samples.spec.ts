import { expect, test } from '@playwright/test';
import { exampleHome, openExample, signUp, v } from './helpers';

const EXAMPLES = [
  { id: 'kabir', verdict: 'on_track', rule: 'R3', headline: 'This is normal for week 5.', banner: 'Kabir, 21' },
  { id: 'arjun', verdict: 'on_track', rule: 'R10', headline: 'You’ve improved since you started.', banner: 'Arjun, 22' },
  { id: 'rohan', verdict: 'talk_to_doctor', rule: 'R7', headline: 'This doesn’t seem to be working. Talk to a doctor.', banner: 'Rohan, 24' },
  { id: 'dev', verdict: 'on_track', rule: 'R2', headline: 'Your bottle is fine to use.', banner: 'Dev, 23' },
] as const;

for (const p of EXAMPLES) {
  test(`example ${p.id}: from first open to the answer in ≤ 3 taps, no network AI`, async ({ page }) => {
    const aiCalls: string[] = [];
    page.on('request', (r) => { if (/\/api\/(ai|voice)\//.test(r.url())) aiCalls.push(r.url()); });
    const t0 = Date.now();
    await openExample(page, p.id); // tap 1 (+ "Try another" taps to reach this example)
    await expect(v(page, 'example-banner')).toContainText(`Example: ${p.banner}`);
    await expect(v(page, 'typed-input')).not.toHaveValue(''); // question already chosen
    await v(page, 'submit-text').click(); // "See answer"
    const card = v(page, 'answer-card');
    await expect(card).toBeVisible({ timeout: 10_000 });
    expect(Date.now() - t0).toBeLessThan(15_000);
    await expect(card).toHaveAttribute('data-rule', new RegExp(`^${p.rule}_`));
    await expect(v(page, 'verdict-mark')).toHaveAttribute('data-verdict', p.verdict);
    await expect(v(page, 'headline')).toHaveText(p.headline);
    await expect(card).toContainText('Your first day');
    await expect(card).toContainText('Today');
    await expect(page.locator('footer')).toContainText('Not medical advice');
    await expect(v(page, 'where-you-are')).toContainText(`Week`); // his week stays visible beside the answer
    await expect(v(page, 'ask-again')).toHaveText('Ask something else');
    // "Why" is at most two sentences
    const why = await v(page, 'what-it-means').innerText();
    expect(why.split(/(?<=[.!?])\s+/).length).toBeLessThanOrEqual(2);
    expect(aiCalls).toEqual([]);
  });
}

test('Kabir is three taps from first open: See how it works → look around → See answer', async ({ page }) => {
  await page.goto('/');
  await v(page, 'see-example').click();
  await v(page, 'story-explore').click();
  await v(page, 'submit-text').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R3_/);
});

test('Rohan books a doctor call; Try another cycles all four and back; Exit returns to setup', async ({ page }) => {
  await openExample(page, 'rohan');
  await v(page, 'submit-text').click();
  await v(page, 'next-step').click();
  await expect(v(page, 'doctor-summary')).toBeVisible();
  await expect(v(page, 'summary-meta')).toContainText('MX2311');
  await expect(v(page, 'doctor-summary')).not.toContainText(/\bhairs\b|shed count/i); // never a hair count
  // The doctor step leads to Man Matters' verified doctors (tagged), with the notes to take along
  await expect(v(page, 'book-consult')).toHaveAttribute('href', /^https:\/\/manmatters\.com\/pages\/experts-landing\?utm_source=thrivepal/);
  await page.goto('/answers');
  await expect(page.locator('[data-testid="past-answer"]:visible')).toHaveCount(4);
  await page.goto('/');
  await expect(v(page, 'home-title')).toContainText('Week 20');
  await v(page, 'try-another').click();
  await expect(v(page, 'example-banner')).toContainText('Dev, 23');
  await v(page, 'try-another').click();
  await expect(v(page, 'example-banner')).toContainText('Kabir, 21');
  await v(page, 'exit-example').click();
  await expect(v(page, 'welcome')).toBeVisible(); // signed out: back to Welcome
});

test('Dev reports the batch; Mosaic page is reachable from About and shows this visit', async ({ page }) => {
  await openExample(page, 'dev');
  await v(page, 'submit-text').click();
  await v(page, 'next-step').click();
  await expect(v(page, 'batch-reported')).toContainText('GX2611');
  await expect(v(page, 'batch-reported')).toContainText('2 other reports this week');
  await page.goto('/');
  await v(page, 'menu-button').click();
  await v(page, 'menu-about').click();
  await v(page, 'for-mosaic').click();
  for (const id of ['panel-doubt', 'panel-quit', 'panel-saved', 'panel-routed', 'panel-batch', 'panel-reorder', 'panel-gap']) await expect(v(page, id)).toBeVisible();
  await expect(v(page, 'insights')).toContainText('from this visit');
  await expect(v(page, 'panel-batch')).toContainText('GX2611');
});

test('desktop is a full-width website: setup card, no phone frame, no margin notes', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('/');
  await expect(v(page, 'welcome')).toBeVisible(); // signed out
  await signUp(page);
  await page.goto('/');
  await expect(v(page, 'product-tiles')).toBeVisible();
  const main = await page.locator('main').evaluate((e) => e.getBoundingClientRect().width);
  expect(main).toBeGreaterThan(1100);
  await expect(page.getByText('Step 1 of 4')).toBeVisible();
  await expect(page.getByText('Sample journeys')).toHaveCount(0);
  await expect(page.locator('aside')).toHaveCount(0);
  // Home opens with where he stands (opens Progress), then "How's it going?" with "Where you are" beside it.
  // Everything else lives in one menu, top right, with the bell beside it.
  await exampleHome(page);
  await expect(v(page, 'journey-card')).toHaveAttribute('href', '/progress');
  await expect(v(page, 'bell')).toBeVisible();
  await v(page, 'menu-button').click();
  await expect(v(page, 'menu-progress')).toBeVisible();
  // The menu covers the full height of the window — not clipped to the top bar (regression).
  const menu = await v(page, 'menu').boundingBox();
  expect(menu!.y).toBeLessThanOrEqual(1);
  expect(menu!.height).toBeGreaterThanOrEqual(898);
  await page.keyboard.press('Escape');
  const [left, right] = await Promise.all([v(page, 'home').boundingBox(), v(page, 'where-you-are').boundingBox()]);
  expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x);
  await page.close();
});

test('Progress: the Home card opens it; it shows the stage he is in, the stages ahead, and why he started', async ({ page }) => {
  await openExample(page, 'kabir');
  await v(page, 'journey-card').click();
  await expect(v(page, 'progress-hero')).toContainText('Stage 2 of 5');
  await expect(v(page, 'stages').locator('[data-state="here"]')).toHaveCount(1);
  await expect(v(page, 'stages').locator('[data-state="done"]')).toHaveCount(1);
  await expect(v(page, 'why-started')).toBeVisible();
  await expect(v(page, 'what-working-looks-like')).toContainText('Fine new hairs along the hairline');
  await expect(v(page, 'timeline')).toContainText('A fair time to judge');
  // "Where you are" beside the ask opens it too
  await page.goto('/');
  await v(page, 'open-progress').click();
  await expect(page).toHaveURL(/\/progress$/);
  // The bell opens a list (or says he's caught up) and never shows Hindi script
  await v(page, 'bell').click();
  await expect(v(page, 'notifications')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/[ऀ-ॿ]/);
});
