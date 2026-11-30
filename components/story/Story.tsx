'use client';
// "See how it works" as a guided story (STORY_V2_PROMPT.md). Eight beats, told with pictures and captions that
// are always on screen, plus a natural-voice narrator once recorded. Beats 4–5 are the real app.
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { CALLOUTS, CHAPTERS, KABIR_ANSWER_ID, NOISE, PAGE_MISSING, PAGE_SAYS, PHOTOS, ROHAN_ANSWER_ID, STAKES, chapterIndex, type Chapter, type Tone } from '@/content/story';
import { exitSample, recordInsight, startSample } from '@/lib/journey';
import { getSettings } from '@/lib/settings';
import { InkButton, cx } from '@/components/primitives/base';
import { Home } from '@/components/screens/Home';
import { AnswerScreen } from '@/components/screens/AnswerScreen';
import { StoryArt } from './Art';
import { Callouts, Spotlight } from './Spotlight';
import RECORDED from '@/public/story/audio/manifest.json';

/** Natural recordings only (scripts/story-audio.mjs). No device voice: until every chapter is recorded,
 *  there is no guide button — captions carry the story. */
const HAS_AUDIO = new Set(Object.keys(RECORDED as Record<string, unknown>));
const GUIDE_READY = CHAPTERS.every((c) => HAS_AUDIO.has(c.id));

const PANEL: Record<Tone, string> = { marigold: 'bg-marigold', sky: 'bg-sky', blush: 'bg-blush', mint: 'bg-mint', cobalt: 'bg-cobalt', teal: 'bg-teal' };
const SEGMENT = ['bg-tomato', 'bg-sky', 'bg-marigold', 'bg-cobalt', 'bg-normal', 'bg-doctor', 'bg-teal', 'bg-mint'];
const LAST = CHAPTERS.length - 1;
const GUIDE = 'tp-story-guide';
const AUTO = 'tp-story-auto';
const RESUME = 'tp-story-chapter';

/** One audio element for the story, pointed at a chapter's narration (kept outside the component on purpose). */
function loadAudio(ref: { current: HTMLAudioElement | null }, src: string, onProgress: (p: number) => void, onEnd: () => void) {
  const a = ref.current ?? new Audio();
  ref.current = a;
  a.src = src;
  a.ontimeupdate = () => onProgress(a.duration ? a.currentTime / a.duration : 0);
  a.onended = onEnd;
  return a;
}

const readHash = () => {
  const n = Number(typeof window === 'undefined' ? NaN : window.location.hash.slice(1));
  return Number.isInteger(n) && n >= 0 && n <= LAST ? n : null;
};

export function Story() {
  const router = useRouter();
  const [idx, setIdx] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [guide, setGuide] = useState(false);
  const [auto, setAuto] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [expanded, setExpanded] = useState(true);
  const audio = useRef<HTMLAudioElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const seen = useRef(new Set<string>());
  const chapter: Chapter | undefined = idx === null ? undefined : CHAPTERS[idx];

  // Start: the example data behind the live chapters, the remembered chapter and guide setting.
  useEffect(() => {
    setGuide(GUIDE_READY && localStorage.getItem(GUIDE) === '1');
    setExpanded(window.matchMedia('(min-width: 768px)').matches); // phones: the guide starts folded so the app shows
    setAuto(localStorage.getItem(AUTO) === '1');
    const fromHash = readHash();
    const resumed = fromHash ?? Number(sessionStorage.getItem(RESUME) ?? 0);
    setIdx(Number.isInteger(resumed) ? Math.min(LAST, Math.max(0, resumed)) : 0);
    (async () => {
      if (getSettings().activeJourneyId !== 'sample-kabir') await startSample('kabir');
      setReady(true);
    })();
    const onPop = () => { const h = readHash(); if (h !== null) setIdx(h); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((n: number, opts: { replace?: boolean } = {}) => {
    const next = Math.min(LAST, Math.max(0, n));
    setIdx(next);
    const url = `#${next}`;
    if (opts.replace) history.replaceState(null, '', url);
    else history.pushState(null, '', url);
  }, []);

  // On every chapter: remember it, count it (locally, for the For Mosaic view), move focus to its title.
  useEffect(() => {
    if (idx === null || !chapter) return;
    sessionStorage.setItem(RESUME, String(idx));
    if (!window.location.hash) history.replaceState(null, '', `#${idx}`);
    if (!seen.current.has(chapter.id)) {
      seen.current.add(chapter.id);
      void recordInsight({ kind: 'story', step: chapter.id });
    }
    heading.current?.focus({ preventScroll: chapter.live !== undefined });
    if (!chapter.live) window.scrollTo({ top: 0 });
  }, [idx, chapter]);

  // Phones: bring the part that matters to the top, above the guide card, when a live chapter opens.
  useEffect(() => {
    if (!ready || !chapter?.live || window.matchMedia('(min-width: 768px)').matches) return;
    const target = chapter.live === 'home' ? 'submit-text' : 'verdict-mark';
    const t = setTimeout(() => {
      const el = [...document.querySelectorAll<HTMLElement>(`[data-testid="${target}"]`)].find((e) => e.offsetParent);
      if (!el) return;
      window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - (chapter.live === 'home' ? 96 : 16)), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, 350);
    return () => clearTimeout(t);
  }, [ready, chapter]);

  // Narration: plays only after the viewer turns the guide on; captions are always on screen.
  const stopAudio = useCallback(() => {
    audio.current?.pause();
    setPlaying(false);
  }, []);
  const playCurrent = useCallback(async () => {
    if (!chapter) return;
    stopAudio();
    setProgress(0);
    const onEnd = () => {
      setPlaying(false);
      setProgress(1);
      if (localStorage.getItem(AUTO) === '1' && !chapter.live && idx !== null && idx < LAST) go(idx + 1);
    };
    if (!HAS_AUDIO.has(chapter.id)) return; // no natural recording → captions only
    try {
      const a = loadAudio(audio, `/story/audio/${chapter.id}.m4a`, setProgress, onEnd);
      await a.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }, [chapter, go, idx, stopAudio]);

  useEffect(() => {
    if (guide && ready) void playCurrent();
    else stopAudio();
    return () => stopAudio();
  }, [idx, guide, ready, playCurrent, stopAudio]);

  useEffect(() => {
    const onHide = () => { if (document.hidden) stopAudio(); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [stopAudio]);

  const toggleGuide = () => {
    const on = !guide;
    localStorage.setItem(GUIDE, on ? '1' : '0');
    setGuide(on);
  };
  const toggleAuto = () => {
    const on = !auto;
    localStorage.setItem(AUTO, on ? '1' : '0');
    setAuto(on);
  };

  const leave = useCallback(async (to: 'exit' | 'explore' | 'sign-up' | 'another') => {
    stopAudio();
    sessionStorage.removeItem(RESUME);
    void recordInsight({ kind: 'story', step: `cta:${to}` });
    if (to === 'exit') { await exitSample(); router.push('/'); }
    else if (to === 'explore') router.push('/');
    else if (to === 'sign-up') { await exitSample(); router.push('/sign-up'); }
    else { await startSample('arjun'); router.push('/'); }
  }, [router, stopAudio]);

  // Keyboard: ←/→ move, Esc leaves. Not while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable="true"]') || idx === null) return;
      if (e.key === 'ArrowRight' && idx < LAST) { e.preventDefault(); go(idx + 1); }
      if (e.key === 'ArrowLeft' && idx > 0) { e.preventDefault(); go(idx - 1); }
      if (e.key === 'Escape') { e.preventDefault(); void leave('exit'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [idx, go, leave]);

  // Swipe on touch (not inside the live app, where people scroll and tap).
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s || idx === null) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? Math.min(LAST, idx + 1) : Math.max(0, idx - 1));
  };

  if (idx === null || !chapter) return <div className="flex-1" aria-busy="true" />;

  const controls = !GUIDE_READY ? null : (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={toggleGuide} aria-pressed={guide} className={cx('tp-press inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 text-[15px] font-bold', guide ? 'bg-ink text-cream' : 'bg-card text-ink')} data-testid="story-guide">
        {guide ? <Volume2 size={18} strokeWidth={2} aria-hidden="true" /> : <VolumeX size={18} strokeWidth={2} aria-hidden="true" />}
        {guide ? 'Guide on' : 'Play the guide'}
      </button>
      {guide && (
        <button type="button" onClick={() => (playing ? stopAudio() : void playCurrent())} className="tp-press grid size-11 place-items-center rounded-full border-2 border-ink bg-card text-ink" aria-label={playing ? 'Pause the guide' : 'Play this chapter again'} data-testid="story-pause">
          {playing ? <Pause size={18} strokeWidth={2} /> : <Play size={18} strokeWidth={2} />}
        </button>
      )}
      {guide && (
        <label className="inline-flex min-h-11 items-center gap-2 px-1 text-[14px] font-semibold text-ink-soft">
          <input type="checkbox" checked={auto} onChange={toggleAuto} className="size-4 accent-[var(--ink)]" data-testid="story-auto" /> Play automatically
        </label>
      )}
    </div>
  );

  const caption = <Caption text={chapter.narration} progress={guide ? progress : -1} />;

  const nav = (primaryLabel = 'Next', hideNext = false, quietNext = false) => (
    <div className="flex items-center justify-between gap-3">
      {idx > 0 ? (
        <button type="button" onClick={() => go(idx - 1)} className="inline-flex min-h-11 items-center px-1 font-semibold text-ink-soft hover:text-ink" data-testid="story-back">← Back</button>
      ) : <span />}
      {!hideNext && (
        <InkButton variant={quietNext ? 'outline' : 'primary'} onClick={() => go(idx + 1)} className="!w-auto min-w-[180px]" testId="story-next">
          {primaryLabel} <span aria-hidden="true">→</span>
        </InkButton>
      )}
    </div>
  );

  const header = (
    <div className="no-print flex flex-col gap-3 pb-4 md:flex-row md:items-center md:justify-between" data-testid="story-header">
      <div className="flex min-w-0 flex-1 items-center gap-1.5" role="progressbar" aria-label="Story progress" aria-valuemin={1} aria-valuemax={CHAPTERS.length} aria-valuenow={idx + 1} aria-valuetext={`Chapter ${idx + 1} of ${CHAPTERS.length}`} data-testid="story-progress">
        {CHAPTERS.map((c, i) => (
          <span key={c.id} className={cx('h-2.5 flex-1 rounded-full border-2 border-ink', i <= idx ? SEGMENT[i] : 'bg-card')} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 md:justify-end">
        {controls}
        <div className="flex items-center gap-1">
          {idx < LAST && <button type="button" onClick={() => go(LAST)} className="min-h-11 px-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid="story-skip">Skip story</button>}
          <button type="button" onClick={() => void leave('exit')} className="min-h-11 px-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid="story-exit">Exit</button>
        </div>
      </div>
    </div>
  );

  // ---------- live chapters: the real app with a guide ----------
  if (chapter.live) {
    const isHome = chapter.live === 'home';
    return (
      <div className="flex flex-1 flex-col pt-3" data-testid="story" data-chapter={chapter.id}>
        {header}
        <div className="pb-[220px] md:pb-10">
          {ready && (isHome
            ? <Home onAnswer={() => go(idx + 1)} />
            : <AnswerScreen id={KABIR_ANSWER_ID} onHome={() => go(idx + 1)} />)}
        </div>
        {ready && (isHome ? <Spotlight target="submit-text" label="Tap See answer" /> : <Callouts targets={CALLOUTS.map((c) => c.target)} />)}
        <section className="tp-rise fixed inset-x-3 bottom-3 z-40 rounded-[24px] border-2 border-ink bg-card p-4 shadow-[var(--shadow-sticker)] md:inset-x-auto md:bottom-6 md:left-[max(2rem,calc((100vw-1200px)/2+2rem))] md:w-[min(440px,calc((100vw-6rem)*0.4))] md:p-5" aria-labelledby="story-title" data-testid="story-guide-card">
          <p className="text-[13px] font-bold uppercase tracking-wide text-ink-soft">Chapter {idx + 1} of {CHAPTERS.length} · the real app</p>
          <h1 id="story-title" ref={heading} tabIndex={-1} className="mt-1 font-display text-[22px] font-extrabold leading-7 outline-none md:text-[26px] md:leading-8">{chapter.title}</h1>
          <button type="button" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} className="mt-1 inline-flex min-h-9 items-center text-[14px] font-semibold text-teal-ink underline underline-offset-4 md:hidden" data-testid="story-guide-toggle">
            {expanded ? 'Hide guide' : 'Show guide'}
          </button>
          {expanded && (isHome ? (
            <p className="mt-1 text-[16px] text-ink-soft">{chapter.line}</p>
          ) : (
            <ol className="mt-2 grid gap-1 text-[15px] leading-6" data-testid="callout-list">
              {CALLOUTS.map((c, i) => (
                <li key={c.target}>
                  <button type="button" className="flex min-h-9 gap-2 text-left hover:underline" onClick={() => [...document.querySelectorAll<HTMLElement>(`[data-testid="${c.target}"]`)].find((e) => e.offsetParent)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cobalt text-[13px] font-extrabold text-white">{i + 1}</span>{c.text}
                  </button>
                </li>
              ))}
            </ol>
          ))}
          <div className="mt-2">{caption}</div>
          <div className="mt-3">
            {isHome ? (
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => go(idx - 1)} className="inline-flex min-h-11 items-center px-1 font-semibold text-ink-soft hover:text-ink" data-testid="story-back">← Back</button>
                <button type="button" onClick={() => go(idx + 1)} className="inline-flex min-h-11 items-center px-1 font-semibold text-teal-ink underline underline-offset-4" data-testid="story-next">Skip this step</button>
              </div>
            ) : nav('Next', false, true)}
          </div>
        </section>
      </div>
    );
  }

  // ---------- story chapters ----------
  const v = chapter.visual!;
  return (
    <div className="flex flex-1 flex-col pt-3" data-testid="story" data-chapter={chapter.id} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      {header}
      <article key={chapter.id} className="tp-slide flex w-full flex-col overflow-hidden rounded-[28px] border-2 border-ink bg-card md:min-h-[540px] md:flex-row" aria-labelledby="story-title">
        <div className={cx('relative flex items-center justify-center border-b-2 border-ink p-5 md:w-[46%] md:border-b-0 md:border-r-2 md:p-8', PANEL[v.tone])}>
          {v.kind === 'photo' ? (
            <figure className="w-full">
              {v.photo.kind === 'screenshot' ? (
                <div className="mx-auto w-full max-w-[220px] overflow-hidden rounded-[24px] border-2 border-ink bg-card shadow-[var(--shadow-sticker)] md:max-w-[340px]">
                  <Image src={v.photo.src} alt={v.photo.alt} width={v.photo.width} height={v.photo.height} sizes="(min-width: 768px) 340px, 80vw" className="h-auto w-full" />
                </div>
              ) : (
                <div className={cx('overflow-hidden rounded-[24px] border-2 border-ink', PANEL[v.tone])}>
                  <Image src={v.photo.src} alt={v.photo.alt} width={v.photo.width} height={v.photo.height} sizes="(min-width: 768px) 520px, 100vw" priority={idx === 0} className="tp-duo aspect-[4/3] h-auto w-full object-cover" />
                </div>
              )}
              <figcaption className="mt-2 text-center text-[12px] font-semibold text-on-color/80">{v.photo.kind === 'screenshot' ? v.photo.source : `Photo: ${v.photo.author} on ${v.photo.source}`}</figcaption>
            </figure>
          ) : (
            <StoryArt art={v.art} className="h-auto w-[44%] max-w-[200px] md:w-[78%] md:max-w-[300px]" />
          )}
        </div>

        <div className="flex flex-1 flex-col gap-4 p-5 md:p-9">
          <p className="text-[13px] font-bold uppercase tracking-wide text-ink-soft">Chapter {idx + 1} of {CHAPTERS.length}</p>
          <h1 id="story-title" ref={heading} tabIndex={-1} className="text-h1 -mt-2 outline-none">{chapter.title}</h1>
          <p className="-mt-2 text-[18px] leading-7 text-ink-soft">{chapter.line}</p>

          {chapter.id === 'stakes' && (
            <div className="grid gap-3 sm:grid-cols-2" data-testid="story-page">
              <div className="rounded-[20px] border-2 border-line bg-cream p-4">
                <p className="text-[13px] font-bold uppercase tracking-wide text-ink-soft">What the page says</p>
                <ul className="mt-2 flex flex-col gap-1.5 text-[16px] font-semibold">{PAGE_SAYS.map((s) => <li key={s}>“{s}”</li>)}</ul>
              </div>
              <div className="rounded-[20px] border-2 border-ink bg-blush p-4 text-on-color">
                <p className="text-[13px] font-bold uppercase tracking-wide">What it doesn’t say</p>
                <p className="mt-2 text-[16px] font-semibold leading-6">{PAGE_MISSING}</p>
              </div>
            </div>
          )}
          {chapter.id === 'noise' && (
            <div className="flex flex-col gap-3" data-testid="story-noise">
              <div className="rounded-[20px] border-2 border-line bg-card p-4 shadow-[3px_3px_0_var(--line-strong)]">
                <p className="flex justify-between text-[13px] font-bold text-ink-soft"><span>{NOISE.friend.from}</span><span>{NOISE.friend.time}</span></p>
                <p className="mt-1 text-[16px]">{NOISE.friend.text}</p>
              </div>
              <div className="flex items-center gap-3 rounded-full border-2 border-line-strong bg-card px-5 py-3 text-[16px] text-ink-soft">
                <span aria-hidden="true" className="size-4 rounded-full border-2 border-ink-soft" />{NOISE.search}
              </div>
              <p className="text-[13px] text-ink-soft">Made up for this story.</p>
            </div>
          )}
          {chapter.id === 'honest-no' && (
            <div className="flex flex-col gap-3" data-testid="story-honest-no">
              <div className="rounded-[22px] border-2 border-ink bg-doctor-soft p-4 text-on-color">
                <p className="text-[13px] font-bold uppercase tracking-wide">Rohan, 24 · minoxidil, week 20</p>
                <p className="mt-1 text-[15px]">“I’ve used it every day. Nothing is changing.”</p>
                <p className="mt-3 font-display text-[22px] font-extrabold leading-7">This doesn’t seem to be working. Talk to a doctor.</p>
                <p className="mt-2 text-[15px]">Next step: a free doctor call, with a one-page summary of his 20 weeks.</p>
              </div>
              <button type="button" onClick={async () => { stopAudio(); void recordInsight({ kind: 'story', step: 'open:rohan' }); await startSample('rohan'); router.push(`/answer/${ROHAN_ANSWER_ID}`); }} className="self-start font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px]" data-testid="story-open-rohan">
                Open Rohan’s real answer
              </button>
            </div>
          )}
          {chapter.id === 'stakes-brand' && (
            <div className="flex flex-col gap-3" data-testid="story-stakes">
              <ol className="grid gap-2.5">
                {STAKES.map((w, i) => (
                  <li key={w.title} className="flex gap-3 rounded-[20px] border-2 border-line bg-cream p-3.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-marigold font-extrabold">{i + 1}</span>
                    <span><span className="block text-[17px] font-bold leading-6">{w.title}</span><span className="text-[15px] text-ink-soft">{w.line}</span></span>
                  </li>
                ))}
              </ol>
              <Link href="/insights" className="self-start font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px]" data-testid="story-mosaic">See the For Mosaic view</Link>
            </div>
          )}

          <div className="mt-auto flex flex-col gap-4 pt-2">
            {caption}
            {chapter.id === 'hook' ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" onClick={() => go(chapterIndex('answer'))} className="inline-flex min-h-11 items-center self-start px-1 font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px]" data-testid="story-skip-answer">Skip to the answer</button>
                <InkButton onClick={() => go(1)} className="!w-auto min-w-[200px]" testId="story-next">What happens next <span aria-hidden="true">→</span></InkButton>
              </div>
            ) : chapter.id === 'your-turn' ? (
              <div className="flex flex-col gap-3">
                <InkButton onClick={() => void leave('sign-up')} testId="story-sign-up">Create a free account</InkButton>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" onClick={() => go(idx - 1)} className="inline-flex min-h-11 items-center px-1 font-semibold text-ink-soft hover:text-ink" data-testid="story-back">← Back</button>
                  <div className="flex flex-wrap gap-4">
                    <button type="button" onClick={() => void leave('another')} className="min-h-11 font-semibold text-teal-ink underline underline-offset-4" data-testid="story-try-another">Try another example</button>
                    <button type="button" onClick={() => void leave('explore')} className="min-h-11 font-semibold text-teal-ink underline underline-offset-4" data-testid="story-explore">Explore Kabir’s app</button>
                  </div>
                </div>
                <Credits />
              </div>
            ) : nav()}
          </div>
        </div>
      </article>
    </div>
  );
}

/** The narration, always on screen; the sentence being spoken is highlighted while the guide plays. */
function Caption({ text, progress }: { text: string; progress: number }) {
  const parts = useMemo(() => text.match(/[^.!?]+[.!?]+["”’]?\s*/g) ?? [text], [text]);
  const total = text.length;
  let acc = 0;
  const current = progress < 0 ? -1 : parts.findIndex((p) => { acc += p.length; return progress * total <= acc; });
  return (
    <p className="flex gap-2 rounded-[16px] bg-cream px-4 py-3 text-[15px] leading-6 text-ink" data-testid="story-caption" aria-live="polite">
      {GUIDE_READY && <Volume2 size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-ink-soft" aria-hidden="true" />}
      <span>
        {parts.map((p, i) => (
          <span key={i} className={i === current ? 'rounded bg-marigold/60 font-semibold' : undefined}>{p}</span>
        ))}
      </span>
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
            {p.kind === 'screenshot' ? ' — screenshot of manmatters.com, 1 Dec 2026, shown to illustrate where Kabir bought it.' : ` — ${p.author}, ${p.source} licence.`}
          </li>
        ))}
        <li>Illustrations: made for Thrivepal. The friend’s message and the search are made up.</li>
      </ul>
    </details>
  );
}
