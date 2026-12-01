// What's on his phone in a story step: a chat with a friend, a search, or Thrivepal itself.
// Drawn, not screenshots — the messages and search results are made up for the story.
import { Camera, Check, Search } from 'lucide-react';
import type { Screen, Storyline } from '@/content/story';
import { Stipple } from '@/components/illustrations';
import { Wordmark } from '@/components/primitives/mark';
import { cx } from '@/components/primitives/base';

export function Phone({ screen, line, time }: { screen: Screen; line: Storyline; time?: string }) {
  const clock = time ?? (screen.kind === 'chat' ? screen.messages.find((m) => m.time)?.time?.replace(/\s?[ap]m$/, '') : undefined) ?? '11:45';
  return (
    <div className="relative mx-auto w-[272px] rounded-[38px] border-[3px] border-ink bg-ink p-[7px] shadow-[var(--shadow-sticker)] md:w-[290px]" data-testid="story-phone" data-screen={screen.kind}>
      <div className="flex h-[362px] flex-col overflow-hidden rounded-[31px] bg-card md:h-[500px]">
        <div className="relative flex h-8 shrink-0 items-center justify-between px-6 text-[12px] font-bold">
          <span>{clock}</span>
          <span aria-hidden="true" className="absolute left-1/2 top-1.5 h-5 w-16 -translate-x-1/2 md:w-20 rounded-full bg-ink" />
          <span aria-hidden="true" className="flex gap-0.5"><i className="h-2.5 w-1 rounded-sm bg-ink" /><i className="h-2.5 w-1 rounded-sm bg-ink" /><i className="h-2.5 w-1 rounded-sm bg-ink/40" /></span>
        </div>
        {screen.kind === 'chat' && <Chat screen={screen} line={line} />}
        {screen.kind === 'search' && <SearchScreen screen={screen} />}
        {screen.kind === 'app' && <AppScreen view={screen.view} line={line} />}
      </div>
    </div>
  );
}

function Chat({ screen, line }: { screen: Extract<Screen, { kind: 'chat' }>; line: Storyline }) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-2.5 border-b-2 border-line px-4 py-2.5">
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-full border-2 border-ink bg-marigold font-display text-[15px] font-extrabold">{screen.with[0]}</span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-bold leading-5">{screen.with}</span>
          <span className="block text-[11px] text-ink-soft">online</span>
        </span>
      </div>
      <ol className="flex flex-1 flex-col justify-end gap-1.5 bg-cream px-3 py-3" aria-label={`${line.name}’s chat with ${screen.with}`}>
        {screen.messages.map((m, i) => (
          <li key={i} style={{ ['--d' as string]: `${120 + i * 260}ms` }} className={cx('tp-rise flex flex-col', m.from === 'him' ? 'items-end' : 'items-start')}>
            {m.time && <span className="my-1 self-center rounded-full bg-card px-2.5 text-[11px] font-semibold text-ink-soft">{m.time}</span>}
            <span className={cx('max-w-[88%] rounded-[14px] border-2 border-ink px-2.5 py-1 text-[12.5px] leading-[17px] md:px-3 md:py-1.5 md:text-[15px] md:leading-5', m.from === 'him' ? 'rounded-br-[5px] bg-sky text-on-color' : 'rounded-bl-[5px] bg-card')}>
              <span className="sr-only">{m.from === 'him' ? `${line.name}: ` : `${screen.with}: `}</span>{m.text}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

function SearchScreen({ screen }: { screen: Extract<Screen, { kind: 'search' }> }) {
  const shades = ['bg-blush', 'bg-mint', 'bg-marigold', 'bg-sky'];
  return (
    <div className="flex flex-1 flex-col gap-2 bg-cream px-3 py-2.5 md:gap-3 md:py-3">
      <div className="flex items-center gap-2 rounded-full border-2 border-ink bg-card px-3.5 py-2 text-[13px] font-semibold md:text-[14px]">
        <Search size={15} strokeWidth={2.5} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{screen.query}</span>
      </div>
      <ol className="flex flex-col gap-1.5 md:gap-2" aria-label="Search results">
        {screen.results.map((r, i) => (
          <li key={r} style={{ ['--d' as string]: `${100 + i * 180}ms` }} className="tp-rise rounded-[12px] border-2 border-line bg-card px-2.5 py-1.5 md:rounded-[14px] md:p-2.5">
            <span aria-hidden="true" className={cx('mb-1.5 hidden h-1.5 w-16 rounded-full md:block', shades[i % shades.length])} />
            <span className="block font-display text-[14px] font-extrabold leading-[18px] md:text-[16px] md:leading-5">“{r}”</span>
            <span aria-hidden="true" className="mt-1.5 hidden h-1.5 w-[80%] rounded-full bg-line md:block" />
          </li>
        ))}
      </ol>
      <p className="mt-auto text-center text-[12px] font-semibold text-ink-soft">…and 2,40,000 more</p>
    </div>
  );
}

function AppScreen({ view, line }: { view: 'knows' | 'home' | 'typing' | 'camera'; line: Storyline }) {
  const a = line.app;
  const top = (
    <div className="flex shrink-0 items-center justify-between border-b-2 border-line px-4 py-2">
      <span aria-hidden="true"><Wordmark className="!text-[19px]" /></span>
      <span className="rounded-full border-2 border-ink bg-marigold px-2 py-0.5 text-[11px] font-bold text-on-color">Week {view === 'knows' ? 0 : a.week}</span>
    </div>
  );
  if (view === 'camera' && a.photo) {
    return (
      <div className="flex flex-1 flex-col bg-ink text-cream">
        <p className="px-4 pt-2 text-center text-[13px] font-semibold">Line up with your first photo</p>
        <div className="relative mx-4 mt-3 flex-1 overflow-hidden rounded-[22px] border-2 border-cream/40 bg-[#3a3631]">
          <Stipple view={a.photo.view} density={a.photo.density} seed={a.photo.seed} className="absolute inset-0 m-auto size-[86%] text-cream/80" />
          <svg viewBox="0 0 100 100" className="absolute inset-0 m-auto size-[86%]" aria-hidden="true">
            {a.photo.view === 'crown'
              ? <circle cx="50" cy="52" r="38" fill="none" stroke="var(--marigold)" strokeWidth="1.6" strokeDasharray="4 3" />
              : <path d="M20 88C14 56 26 22 52 16c22-4 32 14 30 36" fill="none" stroke="var(--marigold)" strokeWidth="1.6" strokeDasharray="4 3" />}
          </svg>
          <span className="absolute left-2.5 top-2.5 rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold text-on-color">Lined up ✓</span>
        </div>
        <p className="mt-2 text-center text-[12px] text-cream/80">{a.photo.label} · same angle as your first day</p>
        <span aria-hidden="true" className="mx-auto my-3 grid size-14 place-items-center rounded-full border-[3px] border-cream bg-marigold text-ink"><Camera size={22} strokeWidth={2.25} /></span>
      </div>
    );
  }
  if (view === 'knows') {
    return (
      <div className="flex flex-1 flex-col">
        {top}
        <div className="flex flex-1 flex-col gap-1.5 bg-cream px-3 py-2 md:gap-2.5 md:py-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">{line.name}’s first day</p>
          <div className="flex items-center gap-2.5 rounded-[14px] border-2 border-ink bg-sky p-2 text-on-color md:rounded-[16px] md:p-2.5">
            {a.photo && <span className="grid size-[46px] shrink-0 place-items-center overflow-hidden rounded-[10px] border-2 border-ink bg-card md:size-[62px] md:rounded-[12px]"><Stipple view={a.photo.view} density={a.photo.density} seed={a.photo.seed} className="size-[42px] text-ink md:size-[58px]" /></span>}
            <p className="font-serif text-[12.5px] italic leading-[17px] md:text-[14px] md:leading-5">“{a.dayOne}”</p>
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft md:mt-1">It knows</p>
          <ul className="flex flex-col gap-1 text-[12.5px] font-semibold md:gap-1.5 md:text-[14px]">
            {[a.product, 'Which week he’s in', a.photo ? `His first ${a.photo.label.toLowerCase()} photo` : 'How he felt at the start', 'What’s normal each week'].map((k, i) => (
              <li key={k} style={{ ['--d' as string]: `${200 + i * 160}ms` }} className="tp-rise flex items-center gap-2 rounded-[10px] border-2 border-line bg-card px-2.5 py-[3px] md:rounded-[12px] md:py-1.5">
                <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-mint"><Check size={13} strokeWidth={3} /></span>{k}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }
  const typed = view === 'typing';
  return (
    <div className="flex flex-1 flex-col">
      {top}
      <div className="flex flex-1 flex-col gap-3 px-4 py-4">
        <p className="text-[13px] font-semibold text-ink-soft">{a.product} · week {a.week}</p>
        <p className="font-display text-[22px] font-extrabold leading-7 md:text-[30px] md:leading-9">Hi {line.name}. How’s it going?</p>
        <div className={cx('min-h-[92px] rounded-[16px] border-2 p-3 text-[15px] leading-5', typed ? 'border-ink bg-card' : 'border-line bg-cream text-ink-soft')}>
          {typed ? <>{a.question}<span aria-hidden="true" className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-ink" /></> : 'Say it the way you’d tell a friend…'}
        </div>
        <span className={cx('mt-auto grid h-12 place-items-center rounded-full border-2 border-ink text-[15px] font-bold', typed ? 'bg-ink text-cream' : 'bg-card text-ink-soft')}>See answer</span>
      </div>
    </div>
  );
}
