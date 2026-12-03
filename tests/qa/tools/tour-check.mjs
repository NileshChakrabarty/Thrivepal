// The guided tour, measured: for every step on a laptop, a phone and in dark mode — the card never covers the
// spotlight, the spotlight is fully on screen and clear of the top bar, the arrow / kind tag / blur are there,
// and axe finds no accessibility violations.   node tests/qa/tools/tour-check.mjs [url]
import { chromium, devices } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const url = process.argv[2] ?? 'https://thrivepal.vercel.app';
const TITLES = ['Ask about any worry here', 'This is your week', 'This is where you started', 'This is what’s next', 'Everything else is in here'];
const KINDS = ['Do this', 'Look here', 'Look here', 'Look here', 'Do this'];
const b = await chromium.launch();
let pass = 0, fail = 0;
const ok = (name, good, detail = '') => { good ? pass++ : fail++; if (!good || process.env.VERBOSE) console.log(`${good ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
for (const [label, opts, theme] of [['laptop', { viewport: { width: 1440, height: 900 } }, 'day'], ['phone', devices['iPhone 13'], 'day'], ['laptop dark', { viewport: { width: 1440, height: 900 } }, 'night']]) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  const r = await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Tour', email: `e2e+tourchk${Date.now()}${label.length}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
  if (!r.ok()) { console.log(`sign-up failed (${r.status()}) for ${label}`); fail++; continue; }
  await p.request.post(url + '/api/sync', { data: { changes: [], settings: { theme, consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } });
  await p.goto(url + '/'); await v('pick-minoxidil-5').click(); await v('start-2-4').click(); await v('typed-input').fill('My temples are going back'); await v('submit-text').click(); await v('skip-photos').click(); await v('home').waitFor();
  await p.goto(url + '/?tour=1'); await v('tour').waitFor();
  for (let i = 0; i < 5; i++) {
    await p.waitForTimeout(900);
    const m = await p.evaluate(() => {
      const card = document.querySelector('[data-testid="tour-card"]').getBoundingClientRect();
      const target = document.querySelector(`[data-testid="${document.querySelector('[data-testid="tour"]').dataset.step}"]`);
      const ring = document.querySelector('[data-testid="tour-badge"]').parentElement.getBoundingClientRect(); // the spotlight as drawn
      const t = { top: ring.top + 10, bottom: ring.bottom - 10, left: ring.left + 10, right: ring.right - 10, height: ring.height - 20 };
      const header = document.querySelector('header')?.getBoundingClientRect();
      const bd = getComputedStyle(document.querySelector('[data-testid="tour-backdrop"]'));
      const overlap = Math.max(0, Math.min(card.right, t.right) - Math.max(card.left, t.left)) * Math.max(0, Math.min(card.bottom, t.bottom) - Math.max(card.top, t.top));
      return {
        title: document.querySelector('#tour-title').textContent, kind: document.querySelector('[data-testid="tour-kind"]').textContent.trim(),
        overlap: Math.round(overlap), cardIn: card.top >= 0 && card.bottom <= innerHeight + 1 && card.left >= 0 && card.right <= innerWidth + 1,
        top: Math.round(t.top), bottom: Math.round(t.bottom), tall: t.height > innerHeight - 300, headerBottom: header ? Math.round(header.bottom) : 0, vh: innerHeight,
        isFixed: getComputedStyle(target).position === 'fixed' || !!target.closest('header'),
        arrow: !!document.querySelector('[data-testid="tour-arrow"]'), blur: (bd.backdropFilter || bd.webkitBackdropFilter || '').includes('blur'), mask: (bd.maskImage || bd.webkitMaskImage || '').includes('svg'),
        cardBg: getComputedStyle(document.querySelector('[data-testid="tour-card"]')).backgroundColor, pageBg: getComputedStyle(document.body).backgroundColor,
      };
    });
    const s = `${label} step ${i + 1}`;
    ok(`${s}: "${TITLES[i]}"`, m.title === TITLES[i], m.title);
    ok(`${s}: tagged "${KINDS[i]}"`, m.kind.toLowerCase() === KINDS[i].toLowerCase(), m.kind);
    ok(`${s}: card doesn't cover the spotlight`, m.overlap === 0, `${m.overlap} px²`);
    ok(`${s}: card fully on screen`, m.cardIn);
    ok(`${s}: spotlight on screen, clear of the top bar`, m.isFixed || (m.top >= m.headerBottom - 2 && (m.tall || m.bottom <= m.vh)), `top ${m.top}, bar ${m.headerBottom}, bottom ${m.bottom}/${m.vh}`);
    ok(`${s}: arrow points at it`, m.arrow);
    ok(`${s}: background blurred with a hole for the spotlight`, m.blur && m.mask);
    ok(`${s}: card colour differs from the page`, m.cardBg !== m.pageBg, `${m.cardBg} vs ${m.pageBg}`);
    if (i === 0) {
      const ax = await new AxeBuilder({ page: p }).include('[data-testid="tour-card"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      ok(`${label}: no accessibility violations in the guide card`, ax.violations.length === 0, ax.violations.map((x) => `${x.id}`).join(', '));
    }
    if (i < 4) await v('tour-next').click(); else await v('tour-next').click();
  }
  ok(`${label}: Done closes the tour`, !(await v('tour').isVisible().catch(() => false)));
  ok(`${label}: no page errors`, errors.length === 0, errors.join(' | ').slice(0, 200));
  await ctx.close();
}
await b.close();
console.log(`\n${pass}/${pass + fail} checks passed`);
process.exit(fail ? 1 : 0);
