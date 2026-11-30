import type { Metadata } from 'next';
import { PRODUCTS } from '@/content/products';

export const metadata: Metadata = { title: 'About' };

const label = 'font-mono text-[11px] leading-[14px] tracking-[0.06em] uppercase text-ink-soft';

export default function About() {
  return (
    <article className="flex flex-col gap-8 pt-4">
      <header>
        <p className={label}>About</p>
        <h1 className="text-h1 mt-2">A quiet companion for slow results.</h1>
      </header>
      <section className="flex flex-col gap-3 font-serif text-[19px] leading-[27px]">
        <p>Young men on hair, beard, energy and dandruff treatments tend to give up in months 1–3 — before slow treatments can work. They judge by memory against price, read normal effects as failure, and leave, often for another brand of the same drug. Those who genuinely aren’t responding are rarely routed to a better plan.</p>
        <p>Thrivepal takes 90 seconds on day one, then stays silent. When doubt hits, it answers with one card: your day one beside today, where you are on the product’s real timeline, and one honest next step.</p>
      </section>

      <section>
        <h2 className="text-h2">How it decides</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Every verdict — on track, too early to tell, or talk to a doctor — comes from fixed, published rules per product (R0–R12, visible under “Why this answer?”). AI never decides the verdict. Groq-hosted open models (Qwen, with GPT-OSS as a text fallback) read labels and photos, sorts what you said, and writes the words within those rules. Sarvam AI transcribes Hinglish speech and reads answers aloud. MediaPipe runs in your browser to check light, steadiness and angle, and to separate hair from scalp. If any AI is unavailable, reviewed templates and keyword rules take over.</p>
      </section>

      <section>
        <h2 className="text-h2">Not medical advice</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Thrivepal is a concept built for the Mosaic Fellowship. It is not an official Man Matters product and does not diagnose any condition. Photo analysis shows trends with stated confidence, never a diagnosis. If something feels very wrong, talk to a doctor. In an emergency, call 112. For emotional distress, Tele-MANAS is free on 14416.</p>
      </section>

      <section>
        <h2 className="text-h2">Clinical content</h2>
        <p className="mt-2 text-[15px] leading-[23px]"><span className="font-mono text-[13px]">Reviewed by: pending clinical review.</span> All product-card content is a conservative draft awaiting review by a doctor. Sources below are marked <span className="font-mono text-[13px]">to_verify</span>: the pages exist, but the claims haven’t been clinically checked.</p>
        <ul className="mt-3 flex flex-col divide-y divide-rule border-y border-rule">
          {PRODUCTS.map((p) => (
            <li key={p.id} className="py-2.5 text-[14px] leading-[20px]">
              <span className="block">{p.name}</span>
              <span className="font-mono text-[11px] text-ink-soft">{p.sourceStatus} · </span>
              {p.sources.map((s, i) => (
                <a key={s.url} href={s.url} className="text-kohl underline decoration-rule-strong underline-offset-2" rel="noreferrer noopener" target="_blank">{s.title}{i < p.sources.length - 1 ? ', ' : ''}</a>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-h2">Health data</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Web apps can’t read Apple Health or Health Connect. In this version, “Connect health data” loads clearly labelled demo numbers. A real version would need a small native app (Health Connect on Android, HealthKit on iOS) that shares only steps, sleep and workouts, with consent.</p>
      </section>

      <section>
        <h2 className="text-h2">Sample journeys</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Kabir, Arjun, Rohan and Dev are fictional. Their visuals are illustrations, never photos of real people. Their voices are synthetic sample audio. Their answers are precomputed and need no network.</p>
      </section>
    </article>
  );
}
