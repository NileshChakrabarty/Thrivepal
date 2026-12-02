'use client';
// "See how it works": pick one of three stories, then follow one person through 12 small steps (STORY_V3_PLAN.md).
// One idea per step. Steps 6–9 are the real app with a single spotlight. The URL holds the place (#kabir/4).
// Narration plays only from natural recordings; without them there is no audio button at all.
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Fragment } from 'react';
import { Check, Frown, Pause, Play, Smile, Volume2, VolumeX } from 'lucide-react';
import { PHOTOS, STORYLINES, storyline, type Beat, type Storyline, type Tone } from '@/content/story';
import { exitSample, recordInsight, startSample } from '@/lib/journey';
import { getSettings } from '@/lib/settings';
import { InkButton, cx } from '@/components/primitives/base';
import { Home } from '@/components/screens/Home';
import { AnswerScreen } from '@/components/screens/AnswerScreen';
import { StoryArt } from './Art';
import { Spotlight } from './Spotlight';
import { Phone } from './Phone';
import { Wordmark } from '@/components/primitives/mark';
import RECORDED from '@/public/story/audio/manifest.json';

const PANEL: Record<Tone, string> = { marigold: 'bg-marigold', sky: 'bg-sky', blush: 'bg-blush', mint: 'bg-mint', cobalt: 'bg-cobalt', teal: 'bg-teal' };
const HAS_AUDIO = new Set(Object.keys(RECORDED as Record<string, unknown>));
const audioKey = (line: Storyline, beat: Beat) => `${line.id}-${beat.id}`;
const guideReady = (line: Storyline) => line.beats.every((b) => HAS_AUDIO.has(audioKey(line, b)));
const GUIDE = 'tp-story-guide';
const AUTO = 'tp-story-auto';

/** `#kabir/4` → Kabir's story, step 4 (1-based). Anything else → the story picker. */
function readHash(): { line: Storyline; step: number } | null {
  if (typeof window === 'undefined') return null;
  const m = /^#([a-z]+)\/(\d+)$/.exec(window.location.hash);
  const line = m ? storyline(m[1]) : undefined;
  if (!line) return null;
  return { line, step: Math.min(line.beats.length, Math.max(1, Number(m![2]))) };
}

function loadAudio(ref: { current: HTMLAudioElement | null }, src: string, onProgress: (p: number) => void, onEnd: () => void) {
  const a = ref.current ?? new Audio();
  ref.current = a;
  a.src = src;
  a.ontimeupdate = () => onProgress(a.duration ? a.currentTime / a.duration : 0);
  a.onended = onEnd;
  return a;
}

export function Story() {
  const router = useRouter();
  const [place, setPlace] = useState<{ line: Storyline; step: number } | null | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [guide, setGuide] = useState(false);
  const [auto, setAuto] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [expanded, setExpanded] = useState(true);
  const audio = useRef<HTMLAudioElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const guideRef = useRef<HTMLElement>(null);
  const guideBottom = useCallback(() => guideRef.current?.getBoundingClientRect().bottom ?? 0, []);
  const seen = useRef(new Set<string>());

  const line = place?.line;
  const step = place?.step ?? 0;
  const beat: Beat | undefined = line?.beats[step - 1];
  const last = line ? line.beats.length : 0;

  // The example data behind a story's live steps (that person's real Home and answer).
  const prepare = useCallback(async (l: Storyline) => {
    setReady(false);
    if (getSettings().activeJourneyId !== `sample-${l.persona}`) await startSample(l.persona);
    setReady(true);
  }, []);

  useEffect(() => {
    setGuide(localStorage.getItem(GUIDE) === '1');
    setAuto(localStorage.getItem(AUTO) === '1');
    setExpanded(window.matchMedia('(min-width: 768px)').matches);
    const at = readHash();
    setPlace(at);
    if (at) void prepare(at.line);
    const onPop = () => { const h = readHash(); setPlace(h); if (h) void prepare(h.line); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [prepare]);

  const go = useCallback((l: Storyline | null, n = 1) => {
    if (!l) { setPlace(null); history.pushState(null, '', '/story'); return; }
    const s = Math.min(l.beats.length, Math.max(1, n));
    setPlace({ line: l, step: s });
    history.pushState(null, '', `#${l.id}/${s}`);
  }, []);

  const choose = (l: Storyline) => { void prepare(l); go(l, 1); };
  const next = useCallback(() => { if (line && step < last) go(line, step + 1); }, [go, line, step, last]);
  const back = useCallback(() => { if (line && step > 1) go(line, step - 1); else go(null); }, [go, line, step]);

  // Count each step once (locally, for the For Mosaic page) and put focus on its title.
  useEffect(() => {
    const key = line && beat ? `${line.id}:${beat.id}` : 'picker';
    if (place === undefined) return;
    if (!seen.current.has(key)) { seen.current.add(key); void recordInsight({ kind: 'story', step: key }); }
    heading.current?.focus({ preventScroll: !!beat?.live });
    if (!beat?.live) window.scrollTo({ top: 0 });
  }, [place, line, beat]);

  // Live steps: bring the highlighted part into view.
  useEffect(() => {
    if (!ready || !beat?.live) return;
    const target = beat.live.target;
    const t = setTimeout(() => {
      const el = [...document.querySelectorAll<HTMLElement>(`[data-testid="${target}"]`)].find((e) => e.offsetParent);
      if (!el) return;
      const r = el.getBoundingClientRect();
      // Phones: the guide card is pinned at the top, so the highlight goes just below it (with room for its label).
      const offset = (guideRef.current?.offsetHeight ?? 0) + 72;
      if (r.top < offset || r.bottom > window.innerHeight - 16) {
        window.scrollTo({ top: Math.max(0, r.top + window.scrollY - offset), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }, 450);
    return () => clearTimeout(t);
  }, [ready, beat]);

  // Narration: natural recordings only.
  const stopAudio = useCallback(() => { audio.current?.pause(); setPlaying(false); }, []);
  const canGuide = !!line && guideReady(line);
  const playCurrent = useCallback(async () => {
    if (!line || !beat || !HAS_AUDIO.has(audioKey(line, beat))) return;
    stopAudio();
    setProgress(0);
    try {
      const a = loadAudio(audio, `/story/audio/${audioKey(line, beat)}.m4a`, setProgress, () => {
        setPlaying(false);
        setProgress(1);
        if (localStorage.getItem(AUTO) === '1' && !beat.live?.tap && step < last) next();
      });
      await a.play();
      setPlaying(true);
    } catch { setPlaying(false); }
  }, [line, beat, step, last, next, stopAudio]);
  useEffect(() => {
    if (guide && canGuide && ready) void playCurrent();
    else stopAudio();
    return () => stopAudio();
  }, [step, line, guide, canGuide, ready, playCurrent, stopAudio]);
  useEffect(() => {
    const onHide = () => { if (document.hidden) stopAudio(); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [stopAudio]);

  const leave = useCallback(async (to: 'exit' | 'explore' | 'sign-up') => {
    stopAudio();
    void recordInsight({ kind: 'story', step: `cta:${to}` });
    if (to === 'explore') { if (!line) await startSample('kabir'); router.push('/'); return; }
    await exitSample();
    router.push(to === 'sign-up' ? '/sign-up' : '/');
  }, [line, router, stopAudio]);

  // Keyboard: ←/→ move, Esc leaves. Not while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight' && line && step < last) { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft' && line) { e.preventDefault(); back(); }
      if (e.key === 'Escape') { e.preventDefault(); void leave('exit'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [line, step, last, next, back, leave]);

  const touch = useRef<{ x: number; y: number } | null>(null);
  const swipe = {
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY }; },
    onPointerUp: (e: React.PointerEvent) => {
      const s = touch.current;
      touch.current = null;
      if (!s || !line) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : back)();
    },
  };

  if (place === undefined) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;

  // ---------- the picker ----------
  if (!line || !beat) {
    return (
      <div className="flex flex-1 flex-col items-center pt-4 md:pt-8" data-testid="story" data-chapter="picker">
        <div className="w-full max-w-[1080px]">
          <p className="inline-flex items-center gap-2 rounded-full bg-marigold px-3 py-1 text-[13px] font-bold uppercase tracking-wide text-on-color">See how Thrivepal works</p>
          <h1 ref={heading} tabIndex={-1} className="text-h1 mt-3 outline-none md:text-[44px] md:leading-[50px]">Week 5. More hair is falling. He’s about to quit.</h1>
          <p className="mt-2 max-w-[680px] text-[18px] leading-7 text-ink-soft">The most common reason people stop. Follow Kabir for a minute — you’ll use the real app on the way.</p>
          <ul className="mt-7 grid gap-5 md:grid-cols-2" data-testid="story-picker">
            {STORYLINES.map((l, i) => {
              const featured = i === 0;
              return (
              <Fragment key={l.id}>
              {i === 1 && <li className="-mb-2 mt-2 md:col-span-2"><p className="eyebrow">Two more stories</p></li>}
              <li style={{ ['--d' as string]: `${i * 90}ms` }} className={cx('tp-rise', featured && 'md:col-span-2')}>
                <button type="button" onClick={() => choose(l)} className={cx('tp-press group flex h-full w-full overflow-hidden rounded-[24px] border border-line bg-card text-left shadow-[var(--shadow-card)] transition-transform hover:-translate-y-1', featured ? 'flex-col md:flex-row' : 'flex-col')} data-testid={`story-pick-${l.id}`}>
                  <span className={cx('relative flex items-end justify-between gap-3 px-5 pb-4 pt-5', featured ? 'h-[170px] md:h-auto md:w-[46%] md:items-center md:px-8' : 'h-[130px]', PANEL[l.tone])}>
                    <span className={cx('relative z-10 max-w-[62%] rounded-[18px] rounded-bl-[5px] border-2 border-ink bg-card px-3.5 py-2.5 font-display font-extrabold shadow-[3px_3px_0_var(--ink)]', featured ? 'text-[18px] leading-6 md:text-[22px] md:leading-7' : 'text-[15px] leading-5')}>“{l.worry}”</span>
                    <StoryArt art={l.art} className={cx('w-auto shrink-0 transition-transform group-hover:-rotate-3', featured ? 'h-[120px] md:h-[190px]' : 'h-[96px]')} />
                  </span>
                  <span className={cx('flex flex-1 flex-col gap-2', featured ? 'p-5 md:p-8' : 'p-5')}>
                    <span className={cx('font-display font-extrabold', featured ? 'text-[28px] leading-9' : 'text-[22px] leading-7')}>{l.name}, {l.age}</span>
                    <span className="self-start rounded-full border-2 border-line-strong px-2.5 py-0.5 text-[13px] font-bold text-ink-soft">{l.about}</span>
                    <span className={cx(featured ? 'text-[18px] leading-7' : 'text-[15px] leading-6')}>{l.situation}</span>
                    <span className="mt-auto flex items-center justify-between pt-3">
                      <span className={cx('inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-bold', featured ? 'bg-marigold text-on-color' : 'bg-ink text-cream group-hover:bg-ink/85')}>{featured ? 'Start' : 'See'} {l.name}’s story <span aria-hidden="true">→</span></span>
                      <span className="text-[13px] font-semibold text-ink-soft">1 min</span>
                    </span>
                  </span>
                </button>
              </li>
              </Fragment>
              );
            })}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => void leave('explore')} className="min-h-11 font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-[6px]" data-testid="story-explore">Skip the story and look around</button>
            <button type="button" onClick={() => void leave('exit')} className="min-h-11 font-semibold text-ink-soft underline underline-offset-4" data-testid="story-exit">Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- shared pieces ----------
  const header = (
    <div className="no-print flex flex-col gap-3 pb-4 md:flex-row md:items-center md:justify-between" data-testid="story-header">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className={cx('hidden shrink-0 items-center gap-2 rounded-full border-2 border-ink px-3 py-1 text-[14px] font-bold text-on-color sm:inline-flex', PANEL[line.tone])}>{line.name}’s story</span>
        <div className="flex min-w-0 flex-1 items-center gap-1" role="progressbar" aria-label={`${line.name}’s story`} aria-valuemin={1} aria-valuemax={last} aria-valuenow={step} aria-valuetext={`Step ${step} of ${last}`} data-testid="story-progress">
          {line.beats.map((b, i) => <span key={b.id} className={cx('h-2 flex-1 rounded-full', i < step ? PANEL[line.tone] : 'bg-line')} />)}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
        {canGuide && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { const on = !guide; localStorage.setItem(GUIDE, on ? '1' : '0'); setGuide(on); }} aria-pressed={guide} className={cx('tp-press inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 text-[15px] font-bold', guide ? 'bg-ink text-cream' : 'bg-card text-ink')} data-testid="story-guide">
              {guide ? <Volume2 size={18} strokeWidth={2} aria-hidden="true" /> : <VolumeX size={18} strokeWidth={2} aria-hidden="true" />}
              {guide ? 'Narrator on' : 'Play narrator'}
            </button>
            {guide && (
              <button type="button" onClick={() => (playing ? stopAudio() : void playCurrent())} className="tp-press grid size-11 place-items-center rounded-full border-2 border-ink bg-card" aria-label={playing ? 'Pause' : 'Play this step again'} data-testid="story-pause">
                {playing ? <Pause size={18} strokeWidth={2} /> : <Play size={18} strokeWidth={2} />}
              </button>
            )}
            {guide && (
              <label className="inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-ink-soft">
                <input type="checkbox" checked={auto} onChange={() => { const on = !auto; localStorage.setItem(AUTO, on ? '1' : '0'); setAuto(on); }} className="size-4 accent-[var(--ink)]" data-testid="story-auto" /> Auto-play
              </label>
            )}
          </div>
        )}
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => go(null)} className="min-h-11 px-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid="story-all">All stories</button>
          {step < last && <button type="button" onClick={() => go(line, last)} className="min-h-11 px-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid="story-skip">Skip to the end</button>}
          <button type="button" onClick={() => void leave('exit')} className="min-h-11 px-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid="story-exit">Exit</button>
        </div>
      </div>
    </div>
  );
  const caption = guide && playing ? <Caption text={beat.narration} progress={progress} /> : null;
  const backLink = <button type="button" onClick={back} className="inline-flex min-h-11 items-center px-1 font-semibold text-ink-soft hover:text-ink" data-testid="story-back">← Back</button>;
  const stepLabel = <p className="text-[13px] font-bold uppercase tracking-wide text-ink-soft">Step {step} of {last}</p>;
  const says = beat.says ? (
    <div className="tp-pop flex items-start gap-2.5" data-testid="story-says">
      <div className="min-w-0">
        <span aria-hidden="true"><Wordmark className="!text-[15px]" /></span>
        <p className="mt-1 rounded-[18px] rounded-tl-[5px] border-2 border-ink bg-mint px-4 py-2.5 font-display text-[19px] font-extrabold leading-6 text-on-color md:text-[22px] md:leading-7"><span className="sr-only">Thrivepal says: </span>{beat.says}</p>
      </div>
    </div>
  ) : null;

  // ---------- the real app, one spotlight; the guide sits top-left ----------
  if (beat.live) {
    const live = beat.live;
    return (
      <div className="flex flex-1 flex-col pt-3" data-testid="story" data-chapter={`${line.id}:${beat.id}`}>
        {header}
        <section ref={guideRef} key={beat.id} className="tp-drop sticky top-2 z-40 rounded-[24px] border border-line bg-card p-4 shadow-[var(--shadow-sticker)] md:top-4 md:flex md:items-center md:gap-8 md:px-7 md:py-5" aria-labelledby="story-title" data-testid="story-guide-card">
          <div className="min-w-0 md:flex-1">
            {stepLabel}
            <h1 id="story-title" ref={heading} tabIndex={-1} className="mt-1 font-display text-[21px] font-extrabold leading-7 outline-none md:text-[28px] md:leading-9">{beat.title}</h1>
            {beat.line && (
              <>
                <p className={cx('mt-1 text-[16px] leading-6 text-ink-soft md:text-[17px]', !expanded && 'hidden md:block')}>{beat.line}</p>
                <button type="button" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} className="inline-flex min-h-9 items-center text-[14px] font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4 md:hidden" data-testid="story-guide-toggle">{expanded ? 'Less' : 'More'}</button>
              </>
            )}
            {caption && <div className="mt-2">{caption}</div>}
          </div>
          {says && <div className="mt-2 md:mt-0 md:w-[38%] md:max-w-[440px] md:shrink-0">{says}</div>}
          <div className="mt-2 flex items-center justify-between gap-2 md:mt-0 md:shrink-0 md:flex-col md:items-end">
            {live.tap
              ? <button type="button" onClick={next} className="order-2 inline-flex min-h-11 items-center px-1 font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4 md:order-1" data-testid="story-next">Skip this step</button>
              : <InkButton variant="outline" onClick={next} className="order-2 !w-auto min-w-[130px] md:order-1" testId="story-next">Next <span aria-hidden="true">→</span></InkButton>}
            <span className="order-1 md:order-2">{backLink}</span>
          </div>
        </section>
        <div className="min-w-0 pb-10 pt-5">
          {ready && (live.screen === 'home'
            ? <Home onAnswer={() => next()} />
            : <AnswerScreen id={line.answerId} onNextStep={() => next()} />)}
        </div>
        {ready && <Spotlight target={live.target} label={live.label} avoidTop={guideBottom} />}
      </div>
    );
  }

  const nav = (
    <div className="flex items-center justify-between gap-3">
      {backLink}
      <InkButton onClick={next} className="!w-auto min-w-[180px]" testId="story-next">Next <span aria-hidden="true">→</span></InkButton>
    </div>
  );

  // ---------- without / with ----------
  if (beat.compare) {
    const c = beat.compare;
    return (
      <div className="flex flex-1 flex-col pt-3" data-testid="story" data-chapter={`${line.id}:${beat.id}`} {...swipe}>
        {header}
        <article key={`${line.id}-${beat.id}`} className="tp-slide flex w-full flex-col gap-5 rounded-[24px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-9" aria-labelledby="story-title">
          {stepLabel}
          <h1 id="story-title" ref={heading} tabIndex={-1} className="text-h1 -mt-3 outline-none">{beat.title}</h1>
          <div className="grid gap-4 md:grid-cols-2" data-testid="story-compare">
            <section className="rounded-[24px] border-2 border-line-strong bg-[#ebe8e3] p-5 text-[#5c5852] grayscale md:p-6" aria-label={`Without Thrivepal`} data-testid="story-without">
              <p className="flex items-center gap-3 font-display text-[22px] font-extrabold text-[#4a4741]"><Frown size={30} strokeWidth={2} aria-hidden="true" /> Without Thrivepal</p>
              <ol className="mt-4 flex flex-col gap-2.5">
                {c.without.map((x, i) => <li key={x} className="flex gap-3 text-[17px] leading-6"><span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 border-[#8a857d] text-[13px] font-bold">{i + 1}</span>{x}</li>)}
              </ol>
            </section>
            <section style={{ ['--d' as string]: '180ms' }} className="tp-pop rounded-[24px] border-2 border-ink bg-mint p-5 text-on-color shadow-[var(--shadow-sticker)] md:p-6" aria-label="With Thrivepal" data-testid="story-with">
              <p className="flex items-center gap-3 font-display text-[22px] font-extrabold"><Smile size={30} strokeWidth={2.25} aria-hidden="true" /> With Thrivepal</p>
              <ol className="mt-4 flex flex-col gap-2.5">
                {c.with.map((x) => <li key={x} className="flex gap-3 text-[17px] font-semibold leading-6"><span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-marigold"><Check size={14} strokeWidth={3} /></span>{x}</li>)}
              </ol>
            </section>
          </div>
          {beat.line && <p className="rounded-[20px] bg-cream px-5 py-4 font-display text-[20px] font-extrabold leading-7 md:text-[24px] md:leading-8">{beat.line}</p>}
          {caption}
          {nav}
        </article>
      </div>
    );
  }

  // ---------- a story step ----------
  const v = beat.visual;
  return (
    <div className="flex flex-1 flex-col pt-3" data-testid="story" data-chapter={`${line.id}:${beat.id}`} {...swipe}>
      {header}
      <article key={`${line.id}-${beat.id}`} className="tp-slide flex w-full flex-col overflow-hidden rounded-[24px] border border-line bg-card shadow-[var(--shadow-card)] md:min-h-[580px] md:flex-row" aria-labelledby="story-title">
        {v && (
          <div className={cx('tp-dots relative flex items-center justify-center px-5 py-4 md:w-[46%] md:p-8', PANEL[v.tone])}>
            {v.kind === 'phone' ? (
              <figure className="w-full">
                <Phone screen={v.screen} line={line} />
                {v.screen.kind !== 'app' && <figcaption className="mt-3 text-center text-[12px] font-semibold text-on-color/80">{v.screen.kind === 'chat' ? 'Messages made up for this story.' : 'Search results made up for this story.'}</figcaption>}
              </figure>
            ) : v.kind === 'photo' ? (
              <figure className="w-full">
                {v.photo.kind === 'screenshot' ? (
                  <div className="mx-auto w-full max-w-[220px] rotate-[-1.5deg] overflow-hidden rounded-[24px] border-2 border-ink bg-card shadow-[var(--shadow-sticker)] md:max-w-[330px]">
                    <Image src={v.photo.src} alt={v.photo.alt} width={v.photo.width} height={v.photo.height} sizes="(min-width: 768px) 330px, 60vw" className="h-auto w-full" />
                  </div>
                ) : (
                  <div className={cx('overflow-hidden rounded-[24px] border-2 border-ink shadow-[var(--shadow-sticker)]', PANEL[v.tone])}>
                    <Image src={v.photo.src} alt={v.photo.alt} width={v.photo.width} height={v.photo.height} sizes="(min-width: 768px) 500px, 100vw" priority={step === 1} className="tp-duo aspect-[4/3] h-auto w-full object-cover" />
                  </div>
                )}
                <figcaption className="mt-3 text-center text-[12px] font-semibold text-on-color/80">{v.photo.kind === 'screenshot' ? v.photo.source : `Photo: ${v.photo.author} on ${v.photo.source}`}</figcaption>
              </figure>
            ) : (
              <span className="grid aspect-square w-[46%] max-w-[200px] place-items-center rounded-full border-2 border-ink bg-card shadow-[var(--shadow-sticker)] md:w-[78%] md:max-w-[320px]">
                <StoryArt art={v.art} className="h-auto w-[78%]" />
              </span>
            )}
          </div>
        )}
        <div className="flex flex-1 flex-col gap-4 p-5 md:p-10">
          {stepLabel}
          <div className="flex flex-col gap-4 md:my-auto">
          <h1 id="story-title" ref={heading} tabIndex={-1} className="text-h1 -mt-2 outline-none md:text-[40px] md:leading-[46px]">{beat.title}</h1>
          {beat.line && <p className="-mt-1 text-[19px] leading-7 text-ink-soft md:text-[20px] md:leading-8">{beat.line}</p>}
          {beat.quote && (
            <blockquote className="relative mt-1 rounded-[24px] rounded-br-[6px] border-2 border-ink bg-sky p-5 text-on-color shadow-[var(--shadow-sticker)]" data-testid="story-quote">
              <p className="text-[13px] font-bold uppercase tracking-wide opacity-80">{line.name} types</p>
              <p className="mt-1 font-display text-[24px] font-extrabold leading-8 md:text-[30px] md:leading-9">“{beat.quote}”</p>
            </blockquote>
          )}
          </div>
          <div className="flex flex-col gap-4 pt-2 md:mt-0">
            {caption}
            {beat.id === 'your-turn' ? (
              <div className="flex flex-col gap-3">
                <InkButton onClick={() => void leave('sign-up')} testId="story-sign-up">Create a free account</InkButton>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {backLink}
                  <div className="flex flex-wrap gap-4">
                    <button type="button" onClick={() => go(null)} className="min-h-11 font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4" data-testid="story-another">Pick another story</button>
                    <button type="button" onClick={() => void leave('explore')} className="min-h-11 font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4" data-testid="story-explore">Look around {line.name}’s app</button>
                  </div>
                </div>
                <Credits />
              </div>
            ) : nav}
          </div>
        </div>
      </article>
    </div>
  );
}

/** Shown only while the narrator speaks; the sentence being spoken is highlighted. */
function Caption({ text, progress }: { text: string; progress: number }) {
  const parts = useMemo(() => text.match(/[^.!?]+[.!?]+["”’]?\s*/g) ?? [text], [text]);
  const ends = parts.reduce<number[]>((all, p) => [...all, (all[all.length - 1] ?? 0) + p.length], []);
  const current = ends.findIndex((end) => progress * text.length <= end);
  return (
    <p className="flex gap-2 rounded-[16px] bg-cream px-4 py-3 text-[15px] leading-6" data-testid="story-caption" aria-live="polite">
      <Volume2 size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-ink-soft" aria-hidden="true" />
      <span>{parts.map((p, i) => <span key={i} className={i === current ? 'rounded bg-marigold/60 font-semibold' : undefined}>{p}</span>)}</span>
    </p>
  );
}

function Credits() {
  return (
    <details className="text-[14px] text-ink-soft" data-testid="story-credits">
      <summary className="inline min-h-11 cursor-pointer font-semibold underline underline-offset-4">Photo credits</summary>
      <ul className="mt-2 flex flex-col gap-1">
        {Object.values(PHOTOS).map((p) => (
          <li key={p.src}>
            <a href={p.page} target="_blank" rel="noreferrer noopener" className="underline underline-offset-4">{p.kind === 'screenshot' ? 'Man Matters product page' : p.alt.replace(/\.$/, '')}</a>
            {p.kind === 'screenshot' ? ' — screenshot of manmatters.com, 1 Dec 2026, shown to illustrate where the product was bought.' : ` — ${p.author}, ${p.source} licence.`}
          </li>
        ))}
        <li>Illustrations: made for Thrivepal. Messages from friends are made up.</li>
      </ul>
    </details>
  );
}
