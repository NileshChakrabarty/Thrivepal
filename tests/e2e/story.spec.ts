// "See how it works": three stories, one person each (docs/story/v3-plan.md).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STORYLINES } from '../../content/story';
import { v } from './helpers';

const chapter = (page: Page) => v(page, 'story').getAttribute('data-chapter');
/** 1-based step number of a beat, so tests survive steps being added. */
const at = (id: string, beat: string) => STORYLINES.find((l) => l.id === id)!.beats.findIndex((b) => b.id === beat) + 1;
const sampleIds = (page: Page) => page.evaluate(() => new Promise<string[]>((res) => {
  const rq = indexedDB.open('thrivepal');
  rq.onsuccess = () => {
    const db = rq.result;
    if (!db.objectStoreNames.contains('journeys')) return res([]);
    const g = db.transaction('journeys').objectStore('journeys').getAll();
    g.onsuccess = () => res((g.result as { id: string }[]).map((j) => j.id).filter((id) => id.startsWith('sample-')));
  };
}));

test('Welcome → pick a story', async ({ page }) => {
  await page.goto('/');
  await v(page, 'see-example').click();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'picker');
  for (const l of STORYLINES) await expect(v(page, `story-pick-${l.id}`)).toContainText(l.worry);
});

for (const line of STORYLINES) {
  test(`${line.name}'s story: start to end, tapping the real app; one person; no AI or server calls`, async ({ page }) => {
    const calls: string[] = [];
    page.on('request', (r) => { if (/\/api\/(ai|voice|sync|media)\b/.test(r.url())) calls.push(r.url()); });
    await page.goto('/story');
    await v(page, `story-pick-${line.id}`).click();
    for (let i = 0; i < line.beats.length; i++) {
      const beat = line.beats[i];
      await expect(v(page, 'story')).toHaveAttribute('data-chapter', `${line.id}:${beat.id}`, { timeout: 10_000 });
      await expect(page.locator('#story-title')).toHaveText(beat.title);
      // One person per story: no other name on story steps.
      if (!beat.live) for (const other of STORYLINES.filter((o) => o.id !== line.id)) await expect(v(page, 'story')).not.toContainText(other.name);
      if (i === line.beats.length - 1) break;
      if (beat.live?.tap) {
        await expect(page.locator('[data-testid="spotlight"]')).toBeAttached();
        await v(page, beat.live.tap).click(); // the real "See answer" / next step
      } else {
        await v(page, 'story-next').click();
      }
    }
    if (line.id === 'rohan') {
      await page.goto(`/story#rohan/${at('rohan', 'answer')}`);
      await expect(v(page, 'headline')).toHaveText('This doesn’t seem to be working. Talk to a doctor.');
    }
    expect(calls).toEqual([]);
  });
}

test('the answer steps show the real answer, one highlight at a time', async ({ page }) => {
  await page.goto(`/story#kabir/${at('kabir', 'answer')}`);
  await expect(v(page, 'headline')).toHaveText('This is normal for week 5.');
  await expect(page.locator('[data-testid="spotlight"]')).toHaveCount(1);
  await v(page, 'story-next').click();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'kabir:proof');
  await expect(page.locator('[data-testid="spotlight"]')).toHaveCount(1);
});

test('keyboard: →/← move, focus on each title, ← from step 1 returns to the picker, Esc leaves and clears the example', async ({ page }) => {
  await page.goto('/story');
  await v(page, 'story-pick-arjun').click();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'arjun:night');
  await expect.poll(() => sampleIds(page)).toContain('sample-arjun');
  await page.keyboard.press('ArrowRight');
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'arjun:doubt');
  await expect(page.locator('#story-title')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'picker');
  await page.keyboard.press('Escape');
  await expect(v(page, 'welcome')).toBeVisible();
  await expect.poll(() => sampleIds(page)).toEqual([]); // Exit clears the example
});

test('reload resumes the step; browser Back moves between steps; "All stories" returns to the picker', async ({ page }) => {
  await page.goto('/story#rohan/2');
  await v(page, 'story-next').click();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'rohan:friend');
  await page.reload();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'rohan:friend');
  await page.goBack();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'rohan:doubt');
  await v(page, 'story-all').click();
  await expect(v(page, 'story')).toHaveAttribute('data-chapter', 'picker');
});

test('no robotic voices: no audio button until every step is recorded naturally; the device voice is never used', async ({ page }) => {
  const manifest = JSON.parse(readFileSync('public/story/audio/manifest.json', 'utf8')) as Record<string, { text: string; engine: string }>;
  for (const [key, m] of Object.entries(manifest)) {
    const [lineId, beatId] = [key.split('-')[0], key.split('-').slice(1).join('-')];
    expect(m.text, key).toBe(STORYLINES.find((l) => l.id === lineId)!.beats.find((b) => b.id === beatId)!.narration);
    expect(['groq', 'gemini', 'sarvam']).toContain(m.engine);
  }
  await page.addInitScript(() => { window.speechSynthesis.speak = () => { (window as unknown as { __tts: number }).__tts = 1; }; });
  for (const l of STORYLINES) {
    await page.goto(`/story#${l.id}/1`);
    await v(page, 'story').waitFor();
    const ready = l.beats.every((b) => manifest[`${l.id}-${b.id}`]);
    await expect(page.locator('[data-testid="story-guide"]')).toHaveCount(ready ? 1 : 0);
  }
  expect(await page.evaluate(() => (window as unknown as { __tts?: number }).__tts ?? 0)).toBe(0);
  const people = JSON.parse(readFileSync('public/audio/manifest.json', 'utf8')) as Record<string, { engine: string }>;
  for (const m of Object.values(people)) expect(['groq', 'gemini', 'sarvam']).toContain(m.engine);
});

test('credits list the Pexels photo and the Man Matters screenshot; images are self-hosted with alt text', async ({ page }) => {
  await page.goto(`/story#kabir/${at('kabir', 'your-turn')}`);
  await v(page, 'story-credits').locator('summary').click();
  await expect(v(page, 'story-credits')).toContainText('Pexels');
  await expect(v(page, 'story-credits')).toContainText('screenshot of manmatters.com');
  for (const s of [1, 2]) {
    await page.goto(`/story#kabir/${s}`);
    await page.reload();
    const img = page.locator('[data-testid="story"] img').first();
    await expect(img).toHaveAttribute('alt', /\w{4,}/);
    expect(await img.getAttribute('src')).toMatch(/^\/_next\/image\?url=%2Fstory%2Fimg%2F|^\/story\/img\//);
  }
});

test('axe (WCAG 2.2 AA): the picker and steps from every story', async ({ page }) => {
  test.setTimeout(120_000);
  const found: string[] = [];
  const stops = ['/story', ...STORYLINES.flatMap((l) => ['night', 'friend', 'companion', 'asks', 'tap', 'answer', 'difference', 'your-turn'].map((b) => `/story#${l.id}/${at(l.id, b)}`))];
  for (const url of stops) {
    await page.goto(url);
    await page.reload();
    await v(page, 'story').waitFor();
    await page.waitForTimeout(1300); // measuring at rest: entry animations (chat messages arrive one by one) finish before contrast is read
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    for (const x of r.violations) found.push(`${url}: ${x.id} — ${x.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`);
  }
  expect(found).toEqual([]);
});
