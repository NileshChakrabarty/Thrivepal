import type { Page } from '@playwright/test';

/** Next.js keeps the previous page mounted but hidden, so always target the visible element. */
export const v = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`).first();

/** Open an example from first launch and land on its Home with the question chosen. */
export async function openExample(page: Page, name: 'kabir' | 'arjun' | 'rohan' | 'dev') {
  const order = ['kabir', 'arjun', 'rohan', 'dev'];
  await page.goto('/');
  await v(page, 'see-example').click();
  await v(page, 'home').waitFor();
  for (let i = 0; i < order.indexOf(name); i++) {
    const before = await v(page, 'example-banner').innerText();
    await v(page, 'try-another').click();
    await page.waitForFunction((b) => document.querySelector('[data-testid="example-banner"]')?.textContent !== b, before);
  }
}

/** Own setup with typing only (no camera, no mic). */
export async function setupTyped(page: Page, product = 'minoxidil-5') {
  await page.goto('/');
  await v(page, `pick-${product}`).click();
  await v(page, 'start-week').click();
  await v(page, 'typed-input').fill("There's a lot of hair in the drain. My temples are going back.");
  await v(page, 'submit-text').click();
  if (product === 'minoxidil-5' || product === 'beard-minoxidil') await v(page, 'skip-photos').click();
  await v(page, 'home').waitFor();
}
