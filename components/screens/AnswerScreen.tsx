'use client';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { buildPersona } from '@/content/personas';
import { findProduct } from '@/content/products';
import { appNow } from '@/lib/settings';
import { reportBatch } from '@/lib/journey';
import { AnswerCard, SafetyCard } from '@/components/AnswerCard';
import { InkButton, ThenNowMark } from '@/components/primitives/base';
import type { Answer, Journey, PhotoRef } from '@/lib/types';

interface Loaded { answer: Answer; journey: Journey; photos: PhotoRef[] }

export function AnswerScreen({ id }: { id: string }) {
  const fromDb = useLiveQuery(async () => {
    const answer = await db().answers.get(id);
    if (!answer) return null;
    const journey = await db().journeys.get(answer.journeyId);
    if (!journey) return null;
    const photos = await db().photos.where('journeyId').equals(journey.id).toArray();
    return { answer, journey, photos } as Loaded;
  }, [id]);
  const [fallback, setFallback] = useState<Loaded | null | undefined>(undefined);

  useEffect(() => {
    if (fromDb !== null) return;
    // Deep link to a sample answer on a fresh device: rebuild it from content (no network).
    const m = /^sample-([a-z]+)-/.exec(id);
    if (!m) { setFallback(null); return; }
    try {
      const b = buildPersona(m[1], appNow());
      const answer = b.answers.find((a) => a.id === id);
      setFallback(answer ? { answer, journey: b.journey, photos: b.photos } : null);
    } catch { setFallback(null); }
  }, [fromDb, id]);

  const data = fromDb ?? fallback;
  if (data === undefined) {
    return (
      <div className="grid flex-1 place-items-center text-ink" aria-busy="true">
        <ThenNowMark size={14} drawing />
      </div>
    );
  }
  if (data === null) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6">
        <h1 className="text-h1">This answer isn’t on this device.</h1>
        <p className="text-ink-soft">Answers are stored only on the phone that asked. Nothing is kept on a server.</p>
        <InkButton href="/">Go home</InkButton>
      </div>
    );
  }
  const { answer, journey, photos } = data;
  if (answer.safety) return <div className="pt-4"><SafetyCard kind={answer.safety} /></div>;
  const card = findProduct(journey.productId);
  if (!card) return null;
  const byId = (pid?: string) => (pid ? photos.find((p) => p.id === pid) : undefined);
  const isPrepared = journey.isSample && answer.id.endsWith('-now');
  return (
    <div className="pt-2">
      <AnswerCard
        answer={answer}
        card={card}
        then={{
          quote: answer.then.quote,
          markers: answer.then.markers,
          photo: byId(answer.then.photoId),
          audioSrc: journey.baseline.audioSrc,
          audioBlobId: answer.then.audioBlobId ?? journey.baseline.audioBlobId,
          waveform: journey.baseline.waveform,
          sampleAudio: journey.isSample,
        }}
        now={{ ...answer.now, photo: byId(answer.now.photoId), batch: journey.batch }}
        staticAudioSrc={isPrepared ? `/audio/${journey.personaId}-answer.m4a` : undefined}
        onReportBatch={() => reportBatch(journey)}
      />
    </div>
  );
}
