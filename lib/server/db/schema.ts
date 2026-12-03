// Database schema. Sign-in is Clerk's; our `user` table (auth-schema.ts) holds one row per Clerk user, keyed by
// the Clerk user id (session, account, verification are left from before Clerk and no longer used). App tables below: every row belongs to one user and is removed with
// them. The full record is kept as jsonb (the app's own types in lib/types.ts); the columns next to it are
// the ones worth querying or indexing.
import { index, integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';

export * from './auth-schema';

const owner = () => text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' });
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

export const journeys = pgTable('journeys', {
  id: text('id').notNull(),
  userId: owner(),
  productId: text('product_id').notNull(),
  startDate: text('start_date').notNull(),
  data: jsonb('data').notNull(),
  updatedAt: updatedAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index('journeys_user_idx').on(t.userId)]);

/** Same shape for every per-journey record. */
function journeyRecords<const N extends string>(name: N, extra: Record<string, ReturnType<typeof text> | ReturnType<typeof integer>> = {}) {
  return pgTable(name, {
    id: text('id').notNull(),
    userId: owner(),
    journeyId: text('journey_id'),
    ...extra,
    data: jsonb('data').notNull(),
    updatedAt: updatedAt(),
  }, (t) => [primaryKey({ columns: [t.userId, t.id] }), index(`${name}_user_idx`).on(t.userId)]);
}

export const doubts = journeyRecords('doubts', { week: integer('week') });
export const answers = journeyRecords('answers', { week: integer('week'), verdict: text('verdict'), ruleId: text('rule_id') });
export const photos = journeyRecords('photos', { week: integer('week'), view: text('view'), blobId: text('blob_id') });
export const shedCounts = journeyRecords('shed_counts', { week: integer('week') });
export const quitEvents = journeyRecords('quit_events', { reason: text('reason') });
export const qualityReports = journeyRecords('quality_reports', { productId: text('product_id'), batch: text('batch') });

/** Photos and voice notes: the bytes are in the private Blob store; this row says who owns which file. */
export const media = pgTable('media', {
  id: text('id').notNull(),
  userId: owner(),
  pathname: text('pathname').notNull(),
  contentType: text('content_type').notNull(),
  size: integer('size').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.id] })]);

/** Language, read-aloud, discreet mode, theme — the settings that should follow you to another device. */
export const userSettings = pgTable('user_settings', {
  userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
  data: jsonb('data').notNull(),
  updatedAt: updatedAt(),
});

export const SYNC_TABLES = { journeys, doubts, answers, photos, shedCounts, quitEvents, qualityReports } as const;
export type SyncTable = keyof typeof SYNC_TABLES;
