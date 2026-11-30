import { expect, test } from '@playwright/test';

const PERSONAS = [
  { id: 'kabir', verdict: 'on_track', rule: 'R3' },
  { id: 'arjun', verdict: 'on_track', rule: 'R10' },
  { id: 'rohan', verdict: 'talk_to_doctor', rule: 'R7' },
  { id: 'dev', verdict: 'on_track', rule: 'R2' },
];

for (const p of PERSONAS) {
  test(`sample ${p.id}: one tap to the answer card in < 10 s, no network AI`, async ({ page }) => {
    const aiCalls: string[] = [];
    page.on('request', (r) => { if (/\/api\/(ai|voice)\//.test(r.url())) aiCalls.push(r.url()); });
    await page.goto('/');
    const t0 = Date.now();
    await page.getByTestId(`persona-${p.id}`).click(); // tap 1
    const card = page.getByTestId('answer-card');
    await expect(card).toBeVisible({ timeout: 10_000 });
    expect(Date.now() - t0).toBeLessThan(10_000);
    await expect(page.getByTestId('verdict-mark')).toHaveAttribute('data-verdict', p.verdict);
    await page.getByText('Why this answer?').click(); // tap 2 (optional)
    await expect(page.getByTestId('rule-id')).toHaveText(p.rule);
    await expect(page.getByText('Not a diagnosis. If something feels very wrong')).toBeVisible();
    expect(aiCalls).toEqual([]);
  });
}

test('sample journeys are explorable: journey home, history dots, doctor summary for Rohan', async ({ page }) => {
  await page.goto('/doubt?sample=rohan');
  await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 10_000 });
  await page.getByTestId('next-step').click();
  await expect(page.getByTestId('doctor-summary')).toBeVisible();
  await expect(page.getByTestId('summary-meta')).toContainText('MX2311');
  await page.getByTestId('book-consult').click();
  await expect(page.getByTestId('consult-booked')).toContainText('Requested');
  await page.goto('/journey');
  await expect(page.getByTestId('week-label')).toContainText('Week 20 of 24');
  await expect(page.locator('a[aria-label^="Answer from week"]')).toHaveCount(4);
  await expect(page.getByTestId('sample-banner')).toBeVisible();
});

test('Dev reports the batch and sees similar reports; insights reflects session events', async ({ page }) => {
  await page.goto('/doubt?sample=dev');
  await expect(page.getByTestId('answer-card')).toBeVisible({ timeout: 10_000 });
  await page.getByTestId('next-step').click();
  await expect(page.getByTestId('batch-reported')).toContainText('GX2611');
  await expect(page.getByTestId('batch-reported')).toContainText('2 similar reports this week');
  await page.goto('/insights');
  for (const id of ['panel-doubt', 'panel-quit', 'panel-saved', 'panel-routed', 'panel-batch', 'panel-gap']) await expect(page.getByTestId(id)).toBeVisible();
  await expect(page.getByTestId('insights')).toContainText('from this session');
  await expect(page.getByTestId('panel-batch')).toContainText('GX2611');
});
