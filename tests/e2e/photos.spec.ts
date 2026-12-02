// Photos where they matter: every hair, beard and scalp product asks for one at the start, he picks the spot that
// worries him, later photos of that spot are compared with it, and everything reaches his account — never anyone else's.
import { expect, test, type Page } from '@playwright/test';
import { signUp, v, gotoReady } from './helpers';

// A real (tiny) JPEG, so the upload path is the one a phone takes.
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');
const upload = async (page: Page) => {
  if (await v(page, 'camera-allow').isVisible().catch(() => false)) await v(page, 'camera-allow').click();
  await page.locator('[data-testid="file-input"]').first().setInputFiles({ name: 'scalp.jpg', mimeType: 'image/jpeg', buffer: JPEG });
};
const synced = (page: Page) => expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tp-outbox') || '[]').length), { timeout: 15_000 }).toBe(0);

test('biotin (a hair product) asks for a starting photo of the spot he picks; a later photo is compared with it; both are saved', async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page);
  await page.goto('/');
  await v(page, 'pick-biotin-gummies').click();
  await v(page, 'start-1-3m').click();
  await v(page, 'skip-bother').click();
  // The spot that worries him
  await expect(v(page, 'view-crown')).toBeVisible();
  await v(page, 'view-crown').click();
  await expect(v(page, 'view-crown')).toHaveAttribute('aria-checked', 'true');
  await v(page, 'take-photo').click();
  await upload(page);
  await v(page, 'home').waitFor({ timeout: 15_000 });
  await expect(v(page, 'photo-ask')).toHaveCount(0); // he has his first photo: no nagging

  // A later photo of the same spot, from My photos
  await page.goto('/photos');
  await expect(v(page, 'my-photos')).toContainText('Crown');
  await v(page, 'add-photo').click();
  await expect(v(page, 'view-crown')).toHaveAttribute('aria-checked', 'true'); // defaults to the spot he tracks
  await v(page, 'open-camera').click();
  await upload(page);
  await expect(v(page, 'photo-saved')).toContainText('next to your first photo');
  await expect(page.getByRole('slider', { name: 'Drag to compare before and now' })).toBeVisible();
  // Compared with the first photo in plain words, with how sure — never a count
  await expect(v(page, 'compare-line')).toBeVisible({ timeout: 20_000 });
  await expect(v(page, 'compare-line')).not.toContainText(/\d+ hairs?/);

  await synced(page);
  const server = await (await page.request.get('/api/sync')).json();
  expect(server.records.photos).toHaveLength(2);
  expect(server.media).toHaveLength(2);
  expect(server.records.journeys[0].baseline.photos[0].view).toBe('crown');
});

test('a hair product with no starting photo asks for one on Home, and it opens the camera on My photos', async ({ page }) => {
  await signUp(page);
  await page.goto('/');
  await v(page, 'pick-minoxidil-5').click();
  await v(page, 'start-2-4').click();
  await v(page, 'skip-bother').click();
  await v(page, 'skip-photos').click();
  await v(page, 'photo-ask').click();
  await expect(v(page, 'take-photo-panel')).toBeVisible();
});

test('energy products never ask for a photo', async ({ page }) => {
  await signUp(page);
  await page.goto('/');
  await v(page, 'pick-t-booster').click();
  await v(page, 'start-2-4').click();
  await v(page, 'skip-bother').click();
  await v(page, 'home').waitFor();
  await expect(v(page, 'photo-ask')).toHaveCount(0);
});

test('one person’s data never reaches another: sync and photos are per account', async ({ browser }) => {
  test.setTimeout(90_000);
  const a = await (await browser.newContext()).newPage();
  await signUp(a, 'Person A');
  await a.goto('/');
  await v(a, 'pick-minoxidil-5').click();
  await v(a, 'start-2-4').click();
  await v(a, 'skip-bother').click();
  await v(a, 'take-photo').click();
  await upload(a);
  await v(a, 'home').waitFor({ timeout: 15_000 });
  await synced(a);
  const mine = await (await a.request.get('/api/sync')).json();
  expect(mine.media).toHaveLength(1);
  const journeyId = mine.records.journeys[0].id;

  const b = await (await browser.newContext()).newPage();
  await signUp(b, 'Person B');
  const theirs = await (await b.request.get('/api/sync')).json();
  expect(theirs.records.journeys ?? []).toHaveLength(0);
  expect(theirs.media).toHaveLength(0);
  // B can't fetch A's photo, and writing a record with A's id only creates B's own copy.
  expect((await b.request.get(`/api/media/${mine.media[0]}`)).status()).toBe(404);
  const w = await b.request.post('/api/sync', { data: { changes: [{ table: 'journeys', op: 'put', id: journeyId, data: { id: journeyId, productId: 'keto-shampoo', startDate: '2026-01-01', hijack: true } }] }, headers: { origin: new URL(b.url()).origin } });
  expect(w.status()).toBeLessThan(500);
  const after = await (await a.request.get('/api/sync')).json();
  expect(after.records.journeys[0].productId).toBe('minoxidil-5');
  expect(after.records.journeys[0].hijack).toBeUndefined();
});

test('"Delete everything" removes his photos from storage too, not just the records', async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page);
  await page.goto('/');
  await v(page, 'pick-minoxidil-5').click();
  await v(page, 'start-2-4').click();
  await v(page, 'skip-bother').click();
  await v(page, 'take-photo').click();
  await upload(page);
  await v(page, 'home').waitFor({ timeout: 15_000 });
  await synced(page);
  const before = await (await page.request.get('/api/sync')).json();
  expect(before.media).toHaveLength(1);
  await gotoReady(page, '/privacy');
  await v(page, 'delete-everything').click();
  await v(page, 'confirm-delete').click();
  await expect(v(page, 'deleted')).toBeVisible();
  const after = await (await page.request.get('/api/sync')).json();
  expect(after.media).toHaveLength(0);
  expect((await page.request.get(`/api/media/${before.media[0]}`)).status()).toBe(404);
});

test('"Download my data" gives him his own records as a file', async ({ page }) => {
  await signUp(page, 'Data Owner');
  await page.goto('/');
  await v(page, 'pick-t-booster').click();
  await v(page, 'start-2-4').click();
  await v(page, 'skip-bother').click();
  await v(page, 'home').waitFor();
  await synced(page);
  await gotoReady(page, '/privacy');
  const [dl] = await Promise.all([page.waitForEvent('download'), v(page, 'download-data').click()]);
  const json = JSON.parse(await (await import('node:fs')).promises.readFile((await dl.path())!, 'utf8'));
  expect(json.account.name).toBe('Data Owner');
  expect(json.records.journeys).toHaveLength(1);
  expect(json.records.journeys[0].productId).toBe('t-booster');
});
