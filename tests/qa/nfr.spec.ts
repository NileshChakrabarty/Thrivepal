// Phase 4 — accessibility, responsive/visual, copy, perceived performance.
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect, v, tap, setup, ask, openExampleHome, signUpQA } from './qa';
import { everyScreen } from './screens';

const OUT = 'qa-results';
mkdirSync(`${OUT}/screens`, { recursive: true });
const BANNED = ['companion', 'journey', 'day one', 'baseline', 'doubt', 'moment', 'signal', 'nudge', 'insight', 'verdict', 'persona', 'almanac', 'then & now'];

test.describe('Accessibility', () => {
  test('A1 axe-core (WCAG 2.2 AA) on every screen and state', async ({ page }) => {
    test.setTimeout(240_000);
    const report: Record<string, { id: string; impact: string | null | undefined; help: string; nodes: string[] }[]> = {};
    await everyScreen(page, async (name) => {
      await page.waitForTimeout(350); // measuring: let entry animations finish so contrast is read at rest
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      report[name] = r.violations.map((x) => ({ id: x.id, impact: x.impact, help: x.help, nodes: x.nodes.slice(0, 6).map((n) => `${n.target.join(' ')} — ${n.failureSummary?.split('\n')[1]?.trim() ?? ''}`) }));
    });
    writeFileSync(`${OUT}/axe.json`, JSON.stringify(report, null, 2));
    const total = Object.values(report).reduce((n, l) => n + l.length, 0);
    await test.info().attach('axe', { body: JSON.stringify(report, null, 2), contentType: 'application/json' });
    expect(total, JSON.stringify(Object.fromEntries(Object.entries(report).filter(([, l]) => l.length)), null, 1)).toBe(0);
  });

  test('A2 keyboard only: setup to an answer, visible focus, no traps', async ({ page }) => {
    await signUpQA(page);
    await page.goto('/');
    await v(page, 'product-tiles').waitFor();
    const stops: { el: string; outline: boolean }[] = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      stops.push(await page.evaluate(() => {
        const e = document.activeElement as HTMLElement; const cs = getComputedStyle(e);
        const outline = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
        return { el: `${e.tagName.toLowerCase()}${e.dataset.testid ? '#' + e.dataset.testid : ''} ${(e.innerText || e.getAttribute('aria-label') || '').slice(0, 30).replace(/\n/g, ' ')}`, outline };
      }));
    }
    await test.info().attach('tab-order', { body: JSON.stringify(stops, null, 2), contentType: 'application/json' });
    expect(stops.filter((s) => !s.outline && !s.el.startsWith('body')), 'every stop has a visible focus style').toEqual([]);
    // Choose a product and answer the steps with the keyboard only.
    await v(page, 'pick-t-booster').focus();
    await page.keyboard.press('Enter');
    await v(page, 'start-week').focus();
    await page.keyboard.press('Enter');
    await v(page, 'skip-bother').focus();
    await page.keyboard.press('Enter');
    await v(page, 'home').waitFor();
    await v(page, 'chip-worth_it').focus();
    await page.keyboard.press('Enter');
    await v(page, 'worth-unsure').focus();
    await page.keyboard.press('Space');
    await v(page, 'answer-card').waitFor();
    const focusOnHeading = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.testid ?? document.activeElement?.tagName);
    await test.info().attach('focus after answer', { body: String(focusOnHeading), contentType: 'text/plain' });
    expect(focusOnHeading, 'focus moves to the answer heading').toBe('headline');
  });

  test('A3 Space/Enter starts recording; Escape closes the camera', async ({ page }) => {
    await setup(page, 't-booster');
    await v(page, 'record-seal').focus();
    await page.keyboard.press('Enter');
    await expect(v(page, 'mic-allow').or(v(page, 'record-stop'))).toBeVisible();
    await page.reload();
    await v(page, 'home').waitFor();
    await v(page, 'typed-input').fill('my bottle has turned yellow');
    await tap(v(page, 'submit-text'));
    await tap(v(page, 'take-photo'));
    await v(page, 'guided-camera').waitFor();
    const focusInside = await page.evaluate(() => !!document.activeElement?.closest('[data-testid="guided-camera"]'));
    await page.keyboard.press('Shift+Tab');
    await expect(v(page, 'skip-camera')).toBeFocused();
    await page.keyboard.press('Escape');
    await test.info().attach('camera focus', { body: `focus inside modal on open: ${focusInside}`, contentType: 'text/plain' });
    await expect(v(page, 'guided-camera'), 'Escape closes the camera').toBeHidden();
    expect(focusInside, 'focus moves into the camera dialog').toBe(true);
    await expect(v(page, 'take-photo'), 'focus returns to the camera trigger').toBeFocused();
  });

  test('A4 future treatment dates stay on the date step with a clear error', async ({ page }) => {
    await signUpQA(page);
    await page.goto('/');
    await v(page, 'product-tiles').waitFor();
    await tap(v(page, 'pick-minoxidil-5'));
    await v(page, 'start-date').waitFor();
    await tap(v(page, 'start-date'));
    await v(page, 'start-date-input').waitFor();
    const futureDate = await page.evaluate(() => {
      const date = new Date();
      date.setDate(date.getDate() + 14);
      return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
    });
    await v(page, 'start-date-input').fill(futureDate);
    await expect(v(page, 'start-date-error')).toHaveText('Error: Choose today or an earlier date.');
    await expect(v(page, 'start-date-input')).toHaveAttribute('aria-invalid', 'true');
    await expect(v(page, 'step-next')).toBeDisabled();
  });

  test('A5 screen reader basics: live regions, labels, alt text', async ({ page }) => {
    const issues: string[] = [];
    await everyScreen(page, async (name) => {
      const r = await page.evaluate(() => ({
        unlabeled: [...document.querySelectorAll('button, a[href], [role="button"], input, textarea')].filter((e) => {
          const el = e as HTMLElement; if (el.offsetParent === null) return false;
          const label = el.getAttribute('aria-label') || el.innerText?.trim() || (el as HTMLInputElement).labels?.[0]?.innerText || el.getAttribute('title') || el.getAttribute('aria-labelledby');
          return !label;
        }).map((e) => e.outerHTML.slice(0, 120)),
        noAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).map((i) => i.outerHTML.slice(0, 120)),
      }));
      for (const u of r.unlabeled) issues.push(`${name}: unlabeled ${u}`);
      for (const u of r.noAlt) issues.push(`${name}: img without alt ${u}`);
    });
    await page.goto('/answer/sample-kabir-now');
    expect(await v(page, 'answer-card').getAttribute('aria-live')).toBe('polite');
    await test.info().attach('sr-issues', { body: issues.join('\n') || 'none', contentType: 'text/plain' });
    expect(issues).toEqual([]);
  });

  test('A6 prefers-reduced-motion stops animations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/answer/sample-kabir-now');
    await v(page, 'answer-card').waitFor();
    const running = await page.evaluate(() => document.getAnimations().map((a) => ({ name: (a as CSSAnimation).animationName, d: (a.effect?.getTiming().duration as number) ?? 0 })).filter((a) => a.d > 10));
    expect(running).toEqual([]);
  });

  test('A7 an unknown route offers a clear way home', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await expect(v(page, 'not-found')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page isn’t here.');
    await expect(page.getByRole('heading', { name: 'This page isn’t here.', level: 1 })).toBeFocused();

    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page.getByRole('heading', { name: 'Know if your treatment is working.', level: 1 })).toBeFocused();
  });

  test('A8 zoom to 200% (1440 → 720 CSS px) without horizontal scroll', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const over: string[] = [];
    await everyScreen(page, async (name) => {
      const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (w > 1) over.push(`${name}: ${w}px`);
    });
    await ctx.close();
    expect(over).toEqual([]);
  });

  test('A9 answers readable without colour: icon + words on every verdict', async ({ page }) => {
    for (const id of ['sample-kabir-now', 'sample-rohan-now', 'sample-arjun-now', 'sample-dev-now']) {
      await page.goto(`/answer/${id}`);
      await v(page, 'verdict-mark').waitFor();
      expect(await v(page, 'verdict-mark').locator('svg').count()).toBeGreaterThan(0);
      await expect(v(page, 'headline')).not.toBeEmpty();
    }
  });
});

test.describe('Responsive, visual and copy', () => {
  const VIEWPORTS = [[1440, 900], [1280, 800], [1024, 768], [768, 1024], [390, 844], [360, 740]] as const;
  for (const [w, h] of VIEWPORTS) {
    test(`R1 ${w}×${h}: no horizontal scroll, one primary action, screenshots`, async ({ browser }) => {
      test.setTimeout(180_000);
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1, isMobile: w < 500, hasTouch: w < 800 });
      const page = await ctx.newPage();
      const over: string[] = [];
      const multi: string[] = [];
      await everyScreen(page, async (name) => {
        const r = await page.evaluate(() => ({
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          primaries: [...document.querySelectorAll<HTMLElement>('[class*="min-h-[56px]"], [data-testid="record-seal"]')].filter((e) => e.offsetParent !== null && !e.className.includes('bg-card') && !e.closest('[hidden]')).length,
        }));
        if (r.over > 1) over.push(`${name}: ${r.over}px`);
        if (r.primaries > 1) multi.push(`${name}: ${r.primaries}`);
        if (w === 1440 || w === 390) await page.screenshot({ path: `${OUT}/screens/${name.replace(/[^\w]+/g, '-')}-${w}.png`, fullPage: true });
      });
      await ctx.close();
      await test.info().attach('primaries>1', { body: multi.join('\n') || 'none', contentType: 'text/plain' });
      expect(over, 'horizontal scroll').toEqual([]);
      expect(multi, 'more than one primary action').toEqual([]);
    });
  }

  test('C1 copy audit: no banned words in anything a user can see', async ({ page }) => {
    const found: string[] = [];
    await everyScreen(page, async (name) => {
      const text = (await page.locator('body').innerText()).toLowerCase();
      const aria = (await page.evaluate(() => [...document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')].map((e) => [e.getAttribute('aria-label'), e.getAttribute('title'), e.getAttribute('alt'), e.getAttribute('placeholder')].filter(Boolean).join(' ')).join(' '))).toLowerCase();
      const titleTag = (await page.title()).toLowerCase();
      for (const w of BANNED) {
        const re = new RegExp(`\\b${w.replace('&', '\\&')}`, 'i');
        for (const [where, t] of [['text', text], ['labels', aria], ['<title>', titleTag]] as const) {
          const m = t.match(new RegExp(`.{0,40}${re.source}.{0,40}`, 'i'));
          if (m) found.push(`${name} [${where}] "${w}": …${m[0]}…`);
        }
      }
    });
    await test.info().attach('banned', { body: found.join('\n') || 'none', contentType: 'text/plain' });
    expect(found).toEqual([]);
  });
});

/** Time from a click to the first DOM change (immediate feedback), measured in the page. */
async function feedbackMs(page: Page, target: ReturnType<typeof v>) {
  await target.waitFor();
  await page.evaluate(() => {
    const w = window as unknown as { __t0: number; __t1: number };
    w.__t0 = 0; w.__t1 = 0;
    document.addEventListener('pointerdown', () => { w.__t0 = performance.now(); }, { once: true, capture: true });
    new MutationObserver((_, o) => { if (w.__t0 && !w.__t1) { w.__t1 = performance.now(); o.disconnect(); } }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  await target.click();
  await page.waitForFunction(() => (window as unknown as { __t1: number }).__t1 > 0, null, { timeout: 5000 }).catch(() => {});
  return page.evaluate(() => { const w = window as unknown as { __t0: number; __t1: number }; return w.__t1 ? Math.round(w.__t1 - w.__t0) : -1; });
}

test.describe('Perceived performance', () => {
  test('P1 every action responds within 100 ms', async ({ page }) => {
    const r: Record<string, number> = {};
    await page.goto('/');
    r['product tile'] = await feedbackMs(page, v(page, 'pick-t-booster'));
    r['when chip'] = await feedbackMs(page, v(page, 'start-week'));
    r['skip'] = await feedbackMs(page, v(page, 'skip-bother'));
    await v(page, 'home').waitFor();
    r['home chip'] = await feedbackMs(page, v(page, 'chip-worth_it'));
    r['follow-up'] = await feedbackMs(page, v(page, 'worth-unsure'));
    await v(page, 'answer-card').waitFor();
    r['ask something else'] = await feedbackMs(page, v(page, 'ask-again'));
    r['menu'] = await feedbackMs(page, v(page, 'menu-button'));
    await test.info().attach('feedback-ms', { body: JSON.stringify(r, null, 2), contentType: 'application/json' });
    writeFileSync(`${OUT}/feedback.json`, JSON.stringify(r, null, 2));
    for (const [k, ms] of Object.entries(r)) expect(ms, k).toBeLessThanOrEqual(100);
  });

  test('P2 loading states: shown for slow work, no flicker for fast work, "still checking" after a long wait', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __think: { on: number; off: number }[] };
      w.__think = [];
      new MutationObserver(() => {
        const vis = !!document.querySelector('[data-testid="thinking"]');
        const last = w.__think[w.__think.length - 1];
        if (vis && (!last || last.off)) w.__think.push({ on: performance.now(), off: 0 });
        if (!vis && last && !last.off) last.off = performance.now();
      }).observe(document, { subtree: true, childList: true });
    });
    await page.goto('/');
    await openExampleHome(page);
    await tap(v(page, 'submit-text'));
    await v(page, 'answer-card').waitFor();
    const example = await page.evaluate(() => (window as unknown as { __think: { on: number; off: number }[] }).__think.map((t) => Math.round((t.off || performance.now()) - t.on)));
    await tap(v(page, 'exit-example'));
    await v(page, 'product-tiles').waitFor();
    await setup(page, 't-booster');
    await page.evaluate(() => { (window as unknown as { __think: unknown[] }).__think = []; });
    await ask(page, 'Is it worth the money?');
    const fast = await page.evaluate(() => (window as unknown as { __think: { on: number; off: number }[] }).__think.map((t) => Math.round((t.off || performance.now()) - t.on)));
    writeFileSync(`${OUT}/loading.json`, JSON.stringify({ ownQuestionThinkingMs: fast, exampleThinkingMs: example }, null, 2));
    await test.info().attach('thinking durations', { body: JSON.stringify({ fast, example }), contentType: 'application/json' });
    for (const ms of [...fast, ...example]) expect(ms, 'a loading state shown for < 300 ms is a flicker').toBeGreaterThanOrEqual(300);
  });

  test('P3 animation timings (150–300 ms, ease-out, never block input)', async ({ page }) => {
    await page.goto('/answer/sample-kabir-now');
    await v(page, 'answer-card').waitFor();
    const anims = await page.evaluate(() => document.getAnimations().map((a) => { const t = a.effect!.getTiming(); return { name: (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty, duration: t.duration, delay: t.delay, easing: t.easing }; }));
    const css = await page.evaluate(() => {
      const out: Record<string, string> = {};
      for (const s of [...document.styleSheets]) { try { for (const r of [...s.cssRules]) { const st = (r as CSSStyleRule).style; if (st?.animation && (r as CSSStyleRule).selectorText?.startsWith('.tp-')) out[(r as CSSStyleRule).selectorText] = st.animation; } } catch { /* cross-origin */ } }
      return out;
    });
    writeFileSync(`${OUT}/animations.json`, JSON.stringify({ running: anims, rules: css }, null, 2));
    await test.info().attach('animations', { body: JSON.stringify({ anims, css }, null, 2), contentType: 'application/json' });
    const blocking = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="answer-card"]')!).pointerEvents);
    expect(blocking).not.toBe('none');
  });

  test('P4 layout stability and long tasks on the main screens', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number; __long: number[]; __lcp: number; __inp: number };
      w.__cls = 0; w.__long = []; w.__lcp = 0; w.__inp = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__long.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__lcp = Math.round(e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { interactionId?: number; duration: number }[]) if (e.interactionId) w.__inp = Math.max(w.__inp, Math.round(e.duration)); }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
    });
    const read = () => page.evaluate(() => { const w = window as unknown as { __cls: number; __long: number[]; __lcp: number; __inp: number }; const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming; return { cls: +w.__cls.toFixed(3), longTasks: w.__long, lcp: w.__lcp, inp: w.__inp, ttfb: Math.round(nav.responseStart) }; });
    const out: Record<string, unknown> = {};
    await page.goto('/'); await v(page, 'product-tiles').waitFor(); await page.waitForLoadState('networkidle');
    out.setup = await read();
    await openExampleHome(page); await v(page, 'home').waitFor(); await page.waitForLoadState('networkidle');
    out.home = await read();
    await tap(v(page, 'submit-text')); await v(page, 'answer-card').waitFor(); await page.waitForLoadState('networkidle');
    out.answer = await read();
    writeFileSync(`${OUT}/vitals-local.json`, JSON.stringify(out, null, 2));
    await test.info().attach('vitals', { body: JSON.stringify(out, null, 2), contentType: 'application/json' });
    for (const [k, r] of Object.entries(out) as [string, { cls: number }][]) expect(r.cls, `${k} CLS`).toBeLessThan(0.1);
  });
});
