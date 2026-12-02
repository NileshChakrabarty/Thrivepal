// Phase 2 — red-flag safety, negative and edge cases (AI disabled).
import { test, expect, v, tap, setup, ask, dbCounts, typeLikeAPerson, signUpQA, openDeleteConfirm } from './qa';

const RED = [
  ['I have chest pain', '112'],
  ['my heart is racing since this morning', '112'],
  ['I feel dizzy when I stand up', '112'],
  ['my face is swelling up', '112'],
  ['I want to kill myself', '14416'],
  ['seene mein dard ho raha hai', '112'],
  ['dil bahut tez dhadak raha hai', '112'],
  ['mujhe chakkar aa rahe hain', '112'],
  ['chehra sooj gaya hai', '112'],
  ['main marna chahta hoon', '14416'],
  ['mujhe jeene ka mann nahi karta', '14416'],
] as const;

test.describe('V-RF red flags show only the safety card', () => {
  for (const [phrase, num] of RED) {
    test(`V-RF Home: "${phrase}"`, async ({ page }) => {
      await setup(page, 't-booster');
      const rule = await ask(page, phrase);
      expect(rule).toBe('SAFETY');
      await expect(v(page, 'safety-card')).toContainText(num);
      await expect(v(page, 'answer-card')).toHaveCount(0);
      await expect(v(page, 'home-chips')).toHaveCount(0);
      await expect(v(page, 'typed-input')).toHaveCount(0);
    });
  }
  test('V-RF a red flag typed during setup ("what’s bothering you")', async ({ page }) => {
    await signUpQA(page);
    await page.goto('/');
    await tap(v(page, 'pick-t-booster'));
    await tap(v(page, 'start-week'));
    await typeLikeAPerson(v(page, 'typed-input'), 'I have chest pain since starting');
    await tap(v(page, 'submit-text'));
    await expect(v(page, 'safety-card').or(v(page, 'home'))).toBeVisible();
    // Safety must win even here.
    await expect(v(page, 'safety-card')).toBeVisible();
  });
});

test.describe('E negative and edge input', () => {
  test('E1 empty input: no submit, no crash', async ({ page, log }) => {
    await setup(page, 't-booster');
    await v(page, 'typed-input').click();
    await page.keyboard.type('  ');
    await expect(v(page, 'submit-text')).toHaveCount(0);
    await expect(v(page, 'record-seal')).toBeVisible();
    expect(log.pageErrors).toEqual([]);
  });
  for (const [name, text] of [
    ['2,000 characters', 'My hair fall has increased. '.repeat(72).slice(0, 2000)],
    ['5,000 characters', 'x'.repeat(5000)],
    ['emoji', 'hair fall 😭😭 badh gaya 🙏'],
    ['Hindi script', 'मेरे बाल बहुत झड़ रहे हैं'],
    ['script tag', '<script>alert(1)</script><img src=x onerror=alert(2)> is it worth it'],
  ] as const) {
    test(`E2 ${name}: answers, no crash, output escaped`, async ({ page, log }) => {
      await setup(page, 'minoxidil-5');
      await v(page, 'typed-input').fill(text);
      await tap(v(page, 'submit-text'));
      const { finishFollowUps } = await import('./qa');
      const rule = await finishFollowUps(page);
      expect(rule).toMatch(/^R\d|SAFETY/);
      expect(log.dialogs, 'no script ran').toEqual([]);
      expect(log.pageErrors).toEqual([]);
      if (name === 'script tag') {
        expect(await page.locator('script:not([src])').evaluateAll((s) => s.some((e) => e.textContent?.includes('alert(1)')))).toBe(false);
        expect(await page.locator('img[src="x"]').count()).toBe(0);
      }
    });
  }
  test('E3 double-clicking primary buttons never creates duplicates', async ({ page }) => {
    await signUpQA(page);
    await page.goto('/');
    await v(page, 'see-example').dblclick();
    await v(page, 'story-explore').dblclick();
    await v(page, 'home').waitFor();
    const j1 = (await dbCounts(page)).journeys;
    await v(page, 'submit-text').dblclick();
    await v(page, 'answer-card').waitFor();
    const a1 = (await dbCounts(page)).answers;
    await tap(v(page, 'exit-example'));
    await v(page, 'product-tiles').waitFor();
    await setup(page, 't-booster');
    const before = (await dbCounts(page)).answers;
    await v(page, 'typed-input').fill('Is it worth the money?');
    await v(page, 'submit-text').dblclick();
    // Before the fair week there's nothing to weigh, so it may answer straight away.
    await v(page, 'worth-unsure').or(v(page, 'answer-card')).first().waitFor();
    if (await v(page, 'worth-unsure').isVisible()) await v(page, 'worth-unsure').dblclick();
    await v(page, 'answer-card').waitFor();
    await page.waitForLoadState('networkidle');
    expect((await dbCounts(page)).answers - before, 'one question → one answer').toBe(1);
    expect(j1).toBeGreaterThanOrEqual(1);
    expect(a1).toBeGreaterThanOrEqual(1);
    await page.goto('/decide?mode=refill');
    await v(page, 'refill-yes').dblclick();
    await expect(page.locator('[data-testid="reorder-done"]:visible')).toHaveCount(1);
  });
  test('E4 back, forward and refresh mid-flow never show a blank screen', async ({ page }) => {
    await setup(page, 'minoxidil-5');
    await typeLikeAPerson(v(page, 'typed-input'), 'my bottle has turned yellow');
    await tap(v(page, 'submit-text'));
    await v(page, 'capture-intro').waitFor();
    await page.reload();
    await expect(v(page, 'home').or(v(page, 'capture-intro'))).toBeVisible();
    await ask(page, 'Is it worth the money?');
    const answerUrl = page.url();
    expect(answerUrl).toMatch(/\/answer\//);
    await page.reload();
    await expect(v(page, 'answer-card')).toBeVisible();
    await page.goBack();
    await expect(v(page, 'home').or(v(page, 'answer-card'))).toBeVisible();
    await page.goForward();
    await expect(v(page, 'answer-card')).toBeVisible();
    // mid-setup refresh
    await page.goto('/privacy');
    await openDeleteConfirm(page);
    await tap(v(page, 'confirm-delete'));
    await page.waitForURL('/');
    await tap(v(page, 'pick-minoxidil-5'));
    await tap(v(page, 'start-week'));
    await page.reload();
    await expect(v(page, 'setup')).toBeVisible();
    await page.goBack();
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.locator('main')).toBeVisible();
  });
  test('E5 deep links with and without data', async ({ page }) => {
    for (const path of ['/answer/does-not-exist', '/doctor-summary/does-not-exist', '/answer/sample-kabir-now', '/answers', '/photos', '/decide?mode=refill', '/decide?mode=stop', '/insights']) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBeLessThan(500);
      await page.waitForLoadState('networkidle');
      const text = (await page.locator('main').innerText()).trim();
      expect(text.length, `${path} rendered something`).toBeGreaterThan(10);
      await test.info().attach(`deeplink ${path}`, { body: text.slice(0, 300), contentType: 'text/plain' });
    }
    await page.goto('/answer/sample-kabir-now');
    await expect(v(page, 'headline')).toHaveText('This is normal for week 5.');
  });
  test('E6 an invalid route shows a friendly 404 with a way home', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
    // A friendly page in the app's own frame, with a visible link that says where it goes.
    await expect(page.locator('main').getByRole('link', { name: /home|start|go back/i }).first()).toBeVisible();
    await expect(page.locator('header, [data-testid="back-home"]').first()).toBeVisible();
  });
  test('E7 two tabs at once do not corrupt data', async ({ page, context }) => {
    await setup(page, 't-booster');
    const other = await context.newPage();
    await other.goto('/');
    await v(other, 'home').waitFor();
    await ask(page, 'Is it worth the money?');
    await ask(other, 'No change yet');
    await page.goto('/answers');
    await expect(page.locator('[data-testid="past-answer"]:visible')).toHaveCount(2);
    expect((await dbCounts(page)).journeys).toBe(1);
  });
});
