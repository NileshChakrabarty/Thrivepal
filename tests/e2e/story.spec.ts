// The guided story behind "Just looking? See how it works" (STORY_PROMPT.md §8).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CHAPTERS } from '../../content/story';
import { v } from './helpers';

const chapter = (page: Page) => v(page, 'story').getAttribute('data-chapter');
const sampleCount = (page: Page) => page.evaluate(() => new Promise<number>((res) => {
  const rq = indexedDB.open('thrivepal');
  rq.onsuccess = () => {
    const db = rq.result;
    if (!db.objectStoreNames.contains('journeys')) return res(0);
    const g = db.transaction('journeys').objectStore('journeys').getAll();
    g.onsuccess = () => res((g.result as { id: string }[]).filter((j) => j.id.startsWith('sample-')).length);
  };
}));

test('Welcome → story → "Your turn" with Next taps only; the real app in the middle; no network AI or server data', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => { if (/\/api\/(ai|voice|sync|media)\b/.test(r.url())) calls.push(r.url()); });
  await page.goto('/');
  await v(page, 'see-example').click();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'hook');
  let taps = 0;
  for (let i = 0; i < 20 && (await chapter(page)) !== 'your-turn'; i++) {
    const id = await chapter(page);
    await expect(v(page, 'story-caption')).toHaveText(CHAPTERS.find((c) => c.id === id)!.narration);
    if (id === 'asks') {
      await expect(v(page, 'spotlight')).toBeAttached();
      await v(page, 'submit-text').click(); // the real "See answer"
      await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'answer', { timeout: 10_000 });
    } else {
      await v(page, 'story-next').click();
    }
    taps++;
  }
  expect(await chapter(page)).toBe('your-turn');
  expect(taps).toBeLessThanOrEqual(8);
  expect(calls).toEqual([]);
});

test('the answer chapter is the real answer card, with numbered callouts', async ({ page }) => {
  await page.goto('/story#4');
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'answer');
  await expect(v(page, 'headline')).toHaveText('This is normal for week 5.');
  for (const n of [1, 2, 3, 4]) await expect(v(page, `callout-${n}`)).toBeAttached();
  await v(page, 'next-step').click(); // the answer's own "Check again at week 10" continues the story
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'honest-no');
});

test('"Skip to the answer" keeps the two-tap path', async ({ page }) => {
  await page.goto('/');
  await v(page, 'see-example').click();
  await v(page, 'story-skip-answer').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R3_/);
});

test('keyboard only: →/← move, focus lands on each title, Esc leaves and clears the example', async ({ page }) => {
  await page.goto('/story');
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'hook');
  await expect.poll(() => sampleCount(page)).toBeGreaterThan(0);
  await page.keyboard.press('ArrowRight');
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'stakes');
  await expect(page.locator('#story-title')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'stakes');
  await page.keyboard.press('Escape');
  await expect(v(page, 'welcome')).toBeVisible();
  await expect.poll(() => sampleCount(page)).toBe(0); // QA-11: Exit clears the example's records
});

test('reload resumes the chapter; browser Back moves between chapters', async ({ page }) => {
  await page.goto('/story');
  await v(page, 'story-next').click();
  await v(page, 'story-next').click();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'noise');
  await page.reload();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'noise');
  await page.goBack();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'stakes');
});

test('no robotic voices: the guide appears only when every chapter has a natural recording; captions match it', async ({ page }) => {
  const manifest = JSON.parse(readFileSync('public/story/audio/manifest.json', 'utf8')) as Record<string, { text: string; engine: string }>;
  for (const [id, m] of Object.entries(manifest)) {
    expect(m.text, `recording for ${id} says the current words`).toBe(CHAPTERS.find((c) => c.id === id)!.narration);
    expect(['groq', 'gemini', 'sarvam']).toContain(m.engine);
  }
  const ready = CHAPTERS.every((c) => manifest[c.id]);
  const spoken: string[] = [];
  await page.addInitScript(() => { window.speechSynthesis.speak = () => { (window as unknown as { __tts: number }).__tts = 1; }; });
  page.on('request', (r) => { if (r.url().includes('/story/audio/')) spoken.push(r.url()); });
  await page.goto('/story');
  await v(page, 'story').waitFor();
  if (!ready) {
    await expect(page.locator('[data-testid="story-guide"]')).toHaveCount(0);
  } else {
    await expect(v(page, 'story-guide')).toHaveAttribute('aria-pressed', 'false');
    await v(page, 'story-guide').click();
    await expect.poll(() => spoken.length).toBeGreaterThan(0);
  }
  for (let i = 0; i < 3; i++) await v(page, 'story-next').click();
  expect(await page.evaluate(() => (window as unknown as { __tts?: number }).__tts ?? 0)).toBe(0); // device voice never used
});

test('photo credits are listed; every story image has alt text and is self-hosted', async ({ page }) => {
  await page.goto(`/story#${CHAPTERS.length - 1}`);
  await v(page, 'story-credits').locator('summary').click();
  await expect(v(page, 'story-credits')).toContainText('Pexels');
  await expect(v(page, 'story-credits')).toContainText('screenshot of manmatters.com');
  for (const id of [0, 1]) {
    await page.goto(`/story#${id}`);
    await page.reload();
    const img = page.locator('[data-testid="story"] img').first();
    await expect(img).toHaveAttribute('alt', /\w{4,}/);
    expect(await img.getAttribute('src')).toMatch(/^\/_next\/image\?url=%2Fstory%2Fimg%2F|^\/story\/img\//);
  }
});

test('every chapter passes axe (WCAG 2.2 AA)', async ({ page }) => {
  test.setTimeout(90_000);
  const found: string[] = [];
  for (let i = 0; i < CHAPTERS.length; i++) {
    await page.goto(`/story#${i}`);
    await page.reload();
    await expect(v(page, 'story')).toHaveAttribute('data-chapter', CHAPTERS[i].id);
    await page.waitForTimeout(500); // measuring at rest: entry animations finish before contrast is read
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    for (const x of r.violations) found.push(`${CHAPTERS[i].id}: ${x.id} — ${x.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`);
  }
  expect(found).toEqual([]);
});
