// First-time tour: spotlights the essentials one at a time, can be stepped through or skipped, and can be
// replayed from the menu. (Automated browsers skip it on their own; ?tour=1 forces it.)
import { expect, test } from '@playwright/test';
import { setupTyped, v } from './helpers';

test('the tour walks through the essentials, then gets out of the way; "Show me around" replays it', async ({ page }) => {
  await setupTyped(page, 'minoxidil-5');
  await page.goto('/?tour=1');
  await expect(v(page, 'tour')).toBeVisible({ timeout: 5000 });
  await expect(v(page, 'tour-card')).toContainText('Ask about any worry here');
  await expect(v(page, 'tour-kind')).toHaveText(/Do this/i); // says whether to act or just look
  await v(page, 'tour-next').click();
  await expect(v(page, 'tour-arrow')).toBeVisible(); // and points at what it means
  await v(page, 'tour-back').click();
  const titles: string[] = [];
  for (let i = 0; i < 12; i++) {
    titles.push(await page.locator('#tour-title').innerText());
    const next = v(page, 'tour-next');
    if ((await next.innerText()) === 'Done') { await next.click(); break; }
    await next.click();
  }
  expect(titles).toEqual(['Ask about any worry here', 'This is your week', 'This is where you started', 'This is what’s next', 'Everything else is in here']);
  await expect(v(page, 'tour')).toHaveCount(0);
  await v(page, 'typed-input').fill('the page is usable again'); // nothing left over the page

  // Replay from the menu, and Skip ends it at once
  await v(page, 'menu-button').click();
  await v(page, 'menu-tour').click();
  await expect(v(page, 'tour')).toBeVisible({ timeout: 5000 });
  await v(page, 'tour-skip').click();
  await expect(v(page, 'tour')).toHaveCount(0);
});
