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
