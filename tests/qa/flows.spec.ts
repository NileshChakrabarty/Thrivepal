// Phase 2 — functional end-to-end (AI disabled → deterministic answers).
import { test, expect, v, tap, setup, ask, dbCounts, finishFollowUps, typeLikeAPerson, PRODUCTS, primaryCount, startRecording, openExampleHome, signUpQA, tapUntil } from './qa';

const FIX = 'tests/qa/fixtures';
const NAMES: Record<string, string> = { 'minoxidil-5': 'Minoxidil', 'beard-minoxidil': 'Beard', 't-booster': 'Shilajit', 'keto-shampoo': 'shampoo|dandruff|keto|flakes' };

test.describe('F1 setup for every category', () => {
  for (const [cat, id] of Object.entries(PRODUCTS)) {
    for (const bother of ['type', 'chip', 'skip'] as const) {
      test(`F1 ${cat}: bother=${bother} → Home shows product and week`, async ({ page }) => {
        const screens = await setup(page, id, { bother });
        expect(screens).toBeLessThanOrEqual(5);
        await expect(v(page, 'home-title')).toContainText('Week 0');
        await expect(v(page, 'where-you-are')).toContainText(new RegExp(NAMES[id], 'i'));
        await expect(v(page, 'where-you-are')).toContainText(/starting/i);
      });
    }
  }
  test('F1 hair: photo by upload is saved as the first photo', async ({ page }) => {
    await setup(page, 'minoxidil-5', { photo: 'upload', uploadFile: `${FIX}/scalp.jpg` });
    expect((await dbCounts(page)).photos).toBe(1);
  });
  test('F1 beard: photo by upload is saved', async ({ page }) => {
    await setup(page, 'beard-minoxidil', { photo: 'upload', uploadFile: `${FIX}/scalp.jpg` });
    expect((await dbCounts(page)).photos).toBe(1);
  });
  test('F1 energy never asks for a setup photo', async ({ page }) => {
    for (const id of ['t-booster']) {
      await page.evaluate(() => indexedDB.deleteDatabase('thrivepal')).catch(() => {});
      await page.evaluate(() => localStorage.clear()).catch(() => {});
      const screens = await setup(page, id);
      expect(screens).toBe(4);
    }
  });
  test('F1 voice with no speech service: falls back to typing with a calm note', async ({ page }) => {
    await signUpQA(page);
    await page.goto('/');
    await tap(v(page, 'pick-minoxidil-5'));
    await tap(v(page, 'start-week'));
    await startRecording(page);
    await page.waitForFunction(() => /0:0[2-9]/.test(document.querySelector('[data-testid="bother"]')?.textContent ?? ''));
    await tap(v(page, 'record-stop'));
    // Either a transcript arrives, or a calm "type it instead" note — never a spinner forever.
    await expect(page.getByText(/couldn’t catch that|Type it instead/).or(v(page, 'submit-text'))).toBeVisible({ timeout: 20_000 });
  });
});

test.describe('F6 week and supply from start dates', () => {
  const cases: [string, RegExp][] = [['start-week', /Week 0/], ['start-2-4', /Week 3/], ['start-1-3m', /Week 8/], ['start-3m', /Week 17/]];
  for (const [when, week] of cases) {
    test(`F6 ${when} → ${week}`, async ({ page }) => {
      await setup(page, 't-booster', { when });
      await expect(v(page, 'home-title')).toContainText(week);
    });
  }
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  for (const [label, daysAgo, week] of [['today', 0, 'Week 0'], ['13 weeks ago', 91, 'Week 13']] as const) {
    test(`F6 pick a date: ${label} → ${week}, supply shown`, async ({ page }) => {
      await signUpQA(page);
      await page.goto('/');
      await tap(v(page, 'pick-t-booster'));
      await tap(v(page, 'start-date'));
      await v(page, 'start-date-input').fill(iso(new Date(Date.now() - daysAgo * 864e5)));
      await tap(v(page, 'step-next'));
      await tap(v(page, 'skip-bother'));
      await v(page, 'home').waitFor();
      await expect(v(page, 'home-title')).toContainText(week);
      await tap(v(page, 'menu-button'));
      await tap(v(page, 'menu-refill'));
      // With no order logged it says so honestly instead of guessing what's left.
      await expect(v(page, 'refill-flow')).toContainText(new RegExp(`${week}\\. (About \\d+ days left|No order logged yet)`));
    });
  }
  test('F6 pick a date: a future date is rejected', async ({ page }) => {
    await signUpQA(page);
    await page.goto('/');
    await tap(v(page, 'pick-t-booster'));
    await tap(v(page, 'start-date'));
    await v(page, 'start-date-input').fill(iso(new Date(Date.now() + 30 * 864e5)));
    const next = v(page, 'step-next');
    const enabled = await next.isEnabled();
    if (enabled) {
      await next.click();
      // If it was accepted, Setup must not end at a negative or future week.
      await tap(v(page, 'skip-bother'));
      await v(page, 'home').waitFor();
      const title = await v(page, 'home-title').innerText();
      expect(title, 'a future start date was accepted').not.toMatch(/Week -|Week 0/);
    }
    expect(enabled, 'Next should stay disabled for a future date').toBe(false);
  });
});

test.describe('F2 Home chips and free text route correctly', () => {
  // Week 0 unless noted. capture = which photo step appears before the answer (or none).
  const cases: { id: string; when?: string; chip?: string; text?: string; capture: string | null; rule: RegExp }[] = [
    // Hair fall: hairs are never counted. With no first photo there is nothing to compare, so no photo step.
    { id: 'minoxidil-5', chip: 'shedding_increase', capture: null, rule: /^R5_/ },
    { id: 'minoxidil-5', when: 'start-2-4', chip: 'shedding_increase', capture: null, rule: /^R3_/ },
    { id: 'minoxidil-5', chip: 'no_change', capture: null, rule: /^R6_/ },
    { id: 'minoxidil-5', chip: 'side_effect', capture: null, rule: /^R9_/ },
    { id: 'minoxidil-5', chip: 'worth_it', capture: null, rule: /^R10_/ },
    // Beard has no "hair fall" chip (shedding isn't a beard worry).
    { id: 'beard-minoxidil', chip: 'no_change', capture: null, rule: /^R6_/ },
    { id: 'beard-minoxidil', chip: 'side_effect', capture: null, rule: /^R9_/ },
    { id: 't-booster', chip: 'no_change', capture: null, rule: /^R6_/ },
    { id: 't-booster', chip: 'side_effect', capture: null, rule: /^R9_/ },
    { id: 't-booster', chip: 'worth_it', capture: null, rule: /^R10_/ },
    { id: 'keto-shampoo', chip: 'no_change', capture: null, rule: /^R6_/ },
    { id: 'keto-shampoo', chip: 'side_effect', capture: 'closeup', rule: /^R9_/ },
    { id: 'keto-shampoo', chip: 'worth_it', capture: null, rule: /^R10_/ },
    { id: 'minoxidil-5', text: 'my bottle has turned yellow', capture: 'bottle', rule: /^R2_/ },
    { id: 'minoxidil-5', text: 'I read on reddit that minoxidil is a scam', capture: null, rule: /^R11_/ },
    { id: 'minoxidil-5', text: 'kuch farak nahi pada', capture: null, rule: /^R6_/ },
    { id: 'minoxidil-5', text: 'baal jhad rahe hain bahut', capture: null, rule: /^R5_/ },
    { id: 't-booster', text: 'is it worth the paisa', capture: null, rule: /^R10_/ },
    // A how-to question is answered from the product's guide (INFO), not given a verdict.
    { id: 'minoxidil-5', text: 'what time of day should I apply it', capture: null, rule: /^INFO$|^R12_|^R11_/ },
  ];
  for (const c of cases) {
    test(`F2 ${c.id} ${c.when ?? 'week 0'} ${c.chip ?? `"${c.text}"`} → ${c.capture ?? 'no photo'} → ${c.rule.source}`, async ({ page }) => {
      await setup(page, c.id, { when: c.when });
      if (c.chip) await tap(v(page, `chip-${c.chip}`));
      else { await typeLikeAPerson(v(page, 'typed-input'), c.text!); await tap(v(page, 'submit-text')); }
      const steps: string[] = [];
      const rule = await finishFollowUps(page, steps);
      const captured = steps.find((s) => s.startsWith('capture:'));
      if (c.capture) expect(captured, `expected a ${c.capture} photo step; saw ${steps.join(' → ')}`).toBeTruthy();
      else expect(captured, `no photo step expected; saw ${steps.join(' → ')}`).toBeUndefined();
      expect(rule).toMatch(c.rule);
    });
  }
  test('F2 "Something else" focuses the text box and asks nothing else', async ({ page }) => {
    await setup(page, 'minoxidil-5');
    await tap(v(page, 'chip-something_else'));
    await expect(v(page, 'typed-input')).toBeFocused();
  });
  test('F2 bottle: smell changed → "Don’t use this bottle" (R1)', async ({ page }) => {
    await setup(page, 'minoxidil-5');
    await typeLikeAPerson(v(page, 'typed-input'), 'my bottle looks different');
    await tap(v(page, 'submit-text'));
    await tap(v(page, 'skip-capture'));
    await tap(v(page, 'q-smell-yes'));
    await tap(v(page, 'q-texture-no'));
    await tap(v(page, 'questions-continue'));
    await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R1_/);
    await expect(v(page, 'headline')).toHaveText('Don’t use this bottle.');
  });
  test('F2 bottle photo taken with the camera (no face needed)', async ({ page }) => {
    await setup(page, 'minoxidil-5');
    await typeLikeAPerson(v(page, 'typed-input'), 'my bottle has turned yellow');
    await tap(v(page, 'submit-text'));
    await tap(v(page, 'take-photo'));
    if (await v(page, 'camera-allow').isVisible().catch(() => false)) await tap(v(page, 'camera-allow'));
    await expect(v(page, 'shutter')).toBeEnabled({ timeout: 15_000 });
    await tap(v(page, 'shutter'));
    const rule = await finishFollowUps(page);
    expect(rule).toMatch(/^R[12]_/);
    expect((await dbCounts(page)).photos).toBeGreaterThanOrEqual(1);
  });
});

test.describe('F3 examples', () => {
  const EX = [
    { name: 'Kabir, 21', banner: 'week 5 of minoxidil', rule: /^R3_/, headline: 'This is normal for week 5.' },
    { name: 'Arjun, 22', banner: 'week 8 of energy capsules', rule: /^R10_/, headline: 'You’ve improved since you started.' },
    { name: 'Rohan, 24', banner: 'week 20 of minoxidil', rule: /^R7_/, headline: 'This doesn’t seem to be working. Talk to a doctor.' },
    { name: 'Dev, 23', banner: 'week 3 of minoxidil', rule: /^R2_/, headline: 'Your bottle is fine to use.' },
  ];
  test('F3 banner, answer and rule for all four; Try another cycles back; zero AI calls @xb', async ({ page, log }) => {
    await page.goto('/');
    await openExampleHome(page);
    for (let i = 0; i < 5; i++) {
      const ex = EX[i % 4];
      await expect(v(page, 'example-banner')).toContainText(`Example: ${ex.name}`);
      await expect(v(page, 'example-banner')).toContainText(ex.banner);
      if (i < 4) {
        await tap(v(page, 'submit-text'));
        await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', ex.rule, { timeout: 15_000 });
        await expect(v(page, 'headline')).toHaveText(ex.headline);
      }
      const before = await v(page, 'example-banner').innerText();
      await tap(v(page, 'try-another'));
      await expect(v(page, 'example-banner')).not.toHaveText(before);
      await v(page, 'home').waitFor();
    }
    expect(log.ai).toEqual([]);
  });
  test('F3 Exit clears all example data and returns to setup @xb', async ({ page }) => {
    await page.goto('/');
    await openExampleHome(page);
    await tap(v(page, 'submit-text'));
    await v(page, 'answer-card').waitFor();
    await tap(v(page, 'exit-example'));
    await v(page, 'welcome').waitFor();
    const counts = await dbCounts(page);
    const sampleLeft = await page.evaluate(() => new Promise<number>((res) => {
      const rq = indexedDB.open('thrivepal');
      rq.onsuccess = () => { const db = rq.result; if (![...db.objectStoreNames].includes('journeys')) return res(0);
        const g = db.transaction('journeys').objectStore('journeys').getAll(); g.onsuccess = () => res(g.result.filter((j: { isSample?: boolean }) => j.isSample).length); };
      rq.onerror = () => res(0);
    }));
    expect(sampleLeft, JSON.stringify(counts)).toBe(0);
    await expect(v(page, 'example-banner')).toHaveCount(0);
  });
  test('F3 after Exit, your own setup shows none of the example’s answers or photos', async ({ page }) => {
    await page.goto('/');
    await openExampleHome(page);
    await tap(v(page, 'submit-text'));
    await v(page, 'answer-card').waitFor();
    await tap(v(page, 'exit-example'));
    await v(page, 'welcome').waitFor();
    await setup(page, 't-booster');
    await page.goto('/answers');
    await v(page, 'past-answers').waitFor();
    await expect(page.locator('[data-testid="past-answer"]:visible')).toHaveCount(0);
    await page.goto('/photos');
    await v(page, 'my-photos').waitFor();
    await expect(v(page, 'my-photos')).not.toContainText(/Kabir/);
    await expect(page.locator('[data-testid="photo-frame"]:visible')).toHaveCount(0);
  });
});

test.describe('F4 answer screen', () => {
  test('F4 headline, Before/Now, Why ≤ 2 sentences, one primary, Ask something else, Not medical advice @xb', async ({ page }) => {
    await page.goto('/');
    await openExampleHome(page);
    await tap(v(page, 'submit-text'));
    await v(page, 'answer-card').waitFor();
    await expect(v(page, 'headline')).toBeVisible();
    await expect(v(page, 'diptych')).toContainText(/Your first day/i);
    await expect(v(page, 'diptych')).toContainText(/Now|Today/i);
    const why = await v(page, 'what-it-means').innerText();
    expect(why.split(/(?<=[.!?])\s+/).filter(Boolean).length).toBeLessThanOrEqual(2);
    expect(await primaryCount(page)).toBe(1);
    await expect(v(page, 'ask-again')).toHaveText('Ask something else');
    await expect(page.getByText('Not medical advice').first()).toBeVisible();
  });
  test('F4 example Listen: a natural recording, or no Listen at all (never a robotic voice)', async ({ page }) => {
    const { readFileSync } = await import('node:fs');
    const recorded = !!JSON.parse(readFileSync('public/audio/manifest.json', 'utf8'))['kabir-answer'];
    await page.goto('/');
    await openExampleHome(page);
    await tap(v(page, 'submit-text'));
    await v(page, 'answer-card').waitFor();
    if (!recorded) { await expect(page.locator('[data-testid="listen"]:visible')).toHaveCount(0); return; }
    const audio = page.waitForResponse((r) => /\/audio\/kabir-answer\.m4a/.test(r.url()));
    await tap(v(page, 'listen'));
    expect((await audio).status()).toBeLessThan(400);
    await expect(v(page, 'listen')).toContainText('Stop');
  });
  test('F4 Listen on your own answer uses the device voice (no key needed)', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __spoken: string[] }).__spoken = [];
      const orig = window.speechSynthesis?.speak?.bind(window.speechSynthesis);
      if (window.speechSynthesis) window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => { (window as unknown as { __spoken: string[] }).__spoken.push(u.text); orig?.(u); };
    });
    await setup(page, 't-booster');
    await ask(page, 'Is it worth the money?');
    await tap(v(page, 'listen'));
    await expect.poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' '))).toContain('.');
  });
  test('F4 Ask something else returns to an empty Home', async ({ page }) => {
    await setup(page, 't-booster');
    await ask(page, 'Is it worth the money?');
    await tap(v(page, 'ask-again'));
    await expect(v(page, 'typed-input')).toHaveValue('');
    await expect(v(page, 'home-chips')).toBeVisible();
  });
});

test.describe('F5 menu items', () => {
  test('F5 My photos shows the comparison slider (Rohan)', async ({ page }) => {
    await page.goto('/');
    await openExampleHome(page);
    for (let i = 0; i < 2; i++) { const b = await v(page, 'example-banner').innerText(); await tap(v(page, 'try-another')); await expect(v(page, 'example-banner')).not.toHaveText(b); }
    await tap(v(page, 'menu-button'));
    await tap(v(page, 'menu-photos'));
    await v(page, 'my-photos').waitFor();
    const slider = v(page, 'my-photos').getByRole('slider');
    await expect(slider).toBeVisible();
    await slider.focus();
    const before = await slider.getAttribute('aria-valuenow');
    await page.keyboard.press('ArrowRight');
    await expect(slider).not.toHaveAttribute('aria-valuenow', before ?? '');
  });
  test('F5 Past answers lists every answer given', async ({ page }) => {
    await setup(page, 't-booster');
    await ask(page, 'Is it worth the money?');
    await tap(v(page, 'ask-again'));
    await tap(v(page, 'chip-no_change'));
    await v(page, 'answer-card').waitFor();
    await tap(v(page, 'menu-button'));
    await tap(v(page, 'menu-answers'));
    await expect(page.locator('[data-testid="past-answer"]:visible')).toHaveCount(2);
  });
  test('F5 Refill: reorder, smaller pack and "not sure" all lead somewhere', async ({ page }) => {
    await setup(page, 't-booster');
    for (const [btn, expectAfter] of [['refill-yes', 'reorder-done'], ['refill-small', 'reorder-done'], ['refill-unsure', 'worth-unsure']] as const) {
      await page.goto('/decide?mode=refill');
      await tap(v(page, btn));
      await expect(v(page, expectAfter)).toBeVisible();
    }
  });
  test('F5 I want to stop: all six reasons record and show their own path', async ({ page }) => {
    await setup(page, 'minoxidil-5');
    for (const r of ['too_early', 'side_effect', 'not_working', 'money', 'need_over', 'other']) {
      await page.goto('/decide?mode=stop');
      await tap(v(page, `reason-${r}`));
      if (r === 'other') {
        await typeLikeAPerson(v(page, 'typed-input'), 'My gym friend says another brand is better');
        await tap(v(page, 'submit-text'));
        await expect(v(page, 'stop-path-switching_brand')).toBeVisible();
      } else await expect(v(page, `stop-path-${r}`)).toBeVisible();
    }
    expect((await dbCounts(page)).quitEvents).toBe(6);
  });
  test('F5 Settings: read aloud and discreet mode persist across reload (English only)', async ({ page }) => {
    await setup(page, 'minoxidil-5', { photo: 'upload', uploadFile: `${FIX}/scalp.jpg` });
    await page.goto('/privacy');
    await tapUntil(v(page, 'toggle-voice'), 'aria-checked', 'true');
    await tapUntil(v(page, 'toggle-discreet'), 'aria-checked', 'true');
    await page.reload();
    await v(page, 'privacy').waitFor();
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('tp-settings') ?? '{}'));
    expect(s).toMatchObject({ language: 'en', voiceReplies: true, discreet: true });
    await page.goto('/photos');
    await expect(page.locator('[data-testid="discreet-cover"]:visible').first()).toBeVisible();
    await page.goto('/');
    await expect.poll(() => v(page, 'where-you-are').innerText()).not.toContain('Minoxidil');
    await expect.poll(() => v(page, 'home-title').innerText()).not.toContain('Minoxidil');
  });
  test('F5 Delete everything clears IndexedDB and localStorage', async ({ page }) => {
    await setup(page, 'minoxidil-5', { photo: 'upload', uploadFile: `${FIX}/scalp.jpg` });
    await page.goto('/privacy');
    await page.locator('html[data-ready="1"]').waitFor({ state: 'attached' });
    await expect(async () => { // the first tap can land before the page is interactive
      if (await v(page, 'delete-everything').isVisible()) await v(page, 'delete-everything').click();
      await expect(v(page, 'confirm-delete')).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await tap(v(page, 'confirm-delete'));
    await v(page, 'deleted').waitFor();
    await page.waitForURL('/');
    // A fresh start: he's asked again what Thrivepal may keep, then picks a product.
    await v(page, 'consent').or(v(page, 'product-tiles')).first().waitFor();
    // Signed in, the app reopens an empty database: check it holds nothing.
    const left = await dbCounts(page);
    expect(Object.entries(left).filter(([k, n]) => n > 0 && k !== 'insightEvents')).toEqual([]);
    const ls = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('tp-') && k !== 'tp-settings' && k !== 'tp-owner' && k !== 'tp-last-active')); // last-active: the idle sign-out timer, not his data
    expect(ls).toEqual([]);
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('tp-settings') ?? '{}'));
    expect(s.activeJourneyId ?? null).toBeNull();
  });
  test('F5 About and the doctor summary (renders, prints to a 1–2 page A4 PDF)', async ({ page }) => {
    await page.goto('/about');
    await expect(v(page, 'about')).toContainText(/112/);
    await page.goto('/');
    await openExampleHome(page);
    for (let i = 0; i < 2; i++) { const b = await v(page, 'example-banner').innerText(); await tap(v(page, 'try-another')); await expect(v(page, 'example-banner')).not.toHaveText(b); }
    await tap(v(page, 'submit-text'));
    await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R7_/);
    await tap(v(page, 'next-step'));
    await v(page, 'doctor-summary').waitFor();
    await expect(v(page, 'doctor-summary')).toContainText(/Minoxidil/);
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ format: 'A4', printBackground: true });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    await test.info().attach('doctor-summary.pdf', { body: pdf, contentType: 'application/pdf' });
    expect(pages).toBeGreaterThanOrEqual(1);
    expect(pages).toBeLessThanOrEqual(2);
  });
});
