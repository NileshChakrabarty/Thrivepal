'use client';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/data/db';
import { buildPersona, naturalAudio } from '@/content/personas';
import { appNow, useSettings } from '@/lib/data/settings';
import { findProduct } from '@/content/products';
import { weekOf } from '@/lib/utils/time';
import { TreatmentShell } from './Shell';
import { reportBatch } from '@/lib/data/journey';
import { AnswerCard, SafetyCard } from '@/components/answer/AnswerCard';
import { Thinking } from '@/components/ui/Thinking';
import { InkButton } from '@/components/ui/base';
import type { Answer, Journey, PhotoRef } from '@/lib/types';

interface Loaded { answer: Answer; journey: Journey; photos: PhotoRef[] }

/** `onHome` is set when the answer is shown inline (offline): links back to Home become buttons. */
export function AnswerScreen({ id, onHome, onNextStep }: { id: string; onHome?: () => void; onNextStep?: () => void }) {
  const fromDb = useLiveQuery(async () => {
    const answer = await db().answers.get(id);
    if (!answer) return null;
    const journey = await db().journeys.get(answer.journeyId);
    if (!journey) return null;
    const photos = await db().photos.where('journeyId').equals(journey.id).toArray();
    return { answer, journey, photos } as Loaded;
  }, [id]);
  const [fallback, setFallback] = useState<Loaded | null | undefined>(undefined);
  useSettings(); // re-render when demo time moves

  useEffect(() => {
    if (fromDb !== null) return;
    // A link to an example answer on a fresh device: rebuild it from content (no network).
    const m = /^sample-([a-z]+)-/.exec(id);
    if (!m) { setFallback(null); return; }
    try {
      const b = buildPersona(m[1], appNow());
      const answer = b.answers.find((a) => a.id === id);
      setFallback(answer ? { answer, journey: b.journey, photos: b.photos } : null);
    } catch { setFallback(null); }
  }, [fromDb, id]);

  const data = fromDb ?? fallback;
  if (data === undefined) return <Thinking line="Checking…" />;
  if (data === null) {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center gap-5">
        <h1 className="text-h1">This answer isn’t in your account.</h1>
        <p className="text-ink-soft">Answers stay on the device that asked.</p>
        <InkButton href="/">Go to home</InkButton>
      </div>
    );
  }
  const { answer, journey, photos } = data;
  if (answer.safety) return <div className="mx-auto w-full max-w-[640px] pt-6"><SafetyCard kind={answer.safety} /></div>;
  const card = findProduct(journey.productId);
  if (!card) return null;
  const byId = (pid?: string) => (pid ? photos.find((p) => p.id === pid) : undefined);
  const isPrepared = journey.isSample && answer.id.endsWith('-now');
  return (
    <div className="pt-4 md:pt-6">
    <TreatmentShell journey={journey} card={card} week={weekOf(journey.startDate, appNow())} showBefore={false}>
    <AnswerCard
      answer={answer}
      onHome={onHome}
      onNextStep={onNextStep}
      then={{
        week: journey.baseline.recordedWeek,
        quote: answer.then.quote,
        markers: answer.then.markers,
        photo: byId(answer.then.photoId),
        audioSrc: journey.baseline.audioSrc,
        audioBlobId: answer.then.audioBlobId ?? journey.baseline.audioBlobId,
        waveform: journey.baseline.waveform,
        sampleAudio: journey.isSample,
      }}
      now={{ ...answer.now, photo: byId(answer.now.photoId), batch: journey.batch }}
      staticAudioSrc={isPrepared && journey.personaId ? naturalAudio(`${journey.personaId}-answer`) : undefined}
      hideListen={journey.isSample && !(isPrepared && journey.personaId && naturalAudio(`${journey.personaId}-answer`))}
      onReportBatch={() => reportBatch(journey)}
    />
    </TreatmentShell>
    </div>
  );
}
