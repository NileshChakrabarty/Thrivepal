// The opening moment: the thrivepal wordmark builds itself, the marigold dot drops onto the "i", and it all
// fades into the app. Plain CSS in the server HTML, so it plays at once without waiting for JavaScript.
// Once per visit (sessionStorage), never blocks taps, and skipped by automated browsers unless ?splash is set.
export function Splash() {
  const letters = ['t', 'h', 'r', 'ı', 'v', 'e', 'p', 'a', 'l'];
  return (
    <div className="tp-splash" aria-hidden="true" data-testid="splash">
      <div className="tp-splash-inner">
        <span className="tp-splash-word font-display">
          {letters.map((l, i) => (
            <span key={i} className="tp-splash-letter" style={{ ['--i' as string]: i }}>
              {l}
              {l === 'ı' && <span className="tp-splash-dot" />}
            </span>
          ))}
        </span>
        <span className="tp-splash-line">Is your treatment working? Ask.</span>
      </div>
    </div>
  );
}

/** Play the opening animation again (the logo does this on every tap). Restarts the CSS animations in place —
 *  the node is React's, so it is never replaced. Still never blocks taps; reduced-motion keeps it brief. */
export function replaySplash() {
  if (typeof document === 'undefined') return;
  const el = document.querySelector<HTMLElement>('.tp-splash');
  if (!el) return;
  document.documentElement.dataset.splash = 'on';
  const nodes = [el, ...el.querySelectorAll<HTMLElement>('*')];
  nodes.forEach((n) => { n.style.animation = 'none'; });
  void el.offsetWidth; // reflow, so the animations start again from the beginning
  nodes.forEach((n) => { n.style.animation = ''; });
}
