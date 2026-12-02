// What the browser and server exchange when syncing. Shared by both sides.
import { z } from 'zod';

export const SYNCED = ['journeys', 'doubts', 'answers', 'photos', 'shedCounts', 'quitEvents', 'qualityReports'] as const;
export type SyncedTable = (typeof SYNCED)[number];

/** Records that belong to an example never leave the device. */
export const isExampleRecord = (row: { id?: unknown; journeyId?: unknown } | undefined) =>
  !!row && (String(row.id ?? '').startsWith('sample-') || String(row.journeyId ?? '').startsWith('sample-'));

/** Files we upload: photos and voice notes saved by putBlob (b_…). The read-aloud cache (tts:…) stays local. */
export const isSyncedBlobId = (id: string) => /^b_[a-z0-9]+$/i.test(id);

export const SETTINGS_SYNCED = ['language', 'voiceReplies', 'discreet', 'theme', 'consent'] as const;

const id = z.string().min(1).max(120).regex(/^[\w.:-]+$/);
export const Change = z.discriminatedUnion('op', [
  z.object({ op: z.literal('put'), table: z.enum(SYNCED), id, data: z.record(z.string(), z.unknown()) }),
  z.object({ op: z.literal('delete'), table: z.enum(SYNCED), id }),
]);
export type Change = z.infer<typeof Change>;
export const PushBody = z.object({
  changes: z.array(Change).max(500),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export interface PullResult {
  user: { id: string; name: string; email: string; createdAt: string };
  settings: Record<string, unknown> | null;
  records: Record<SyncedTable, Record<string, unknown>[]>;
  media: string[];
}
