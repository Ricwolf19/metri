import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';

import { db } from '@/db/client';
import { waterLogs, type WaterLog } from '@/db/schema';
import { recordDeletion } from '@/features/sync/tombstones';
import { randomId } from '@/lib/crypto';

/** One drink on `date` ('YYYY-MM-DD'), in whole millilitres. */
export const addWater = (userId: string, date: string, ml: number): WaterLog => {
  const [row] = db
    .insert(waterLogs)
    .values({ id: randomId(), userId, date, ml: Math.round(ml) })
    .returning()
    .all();
  return row;
};

export const deleteWater = (id: string): void => {
  db.delete(waterLogs).where(eq(waterLogs.id, id)).run();
  recordDeletion('water_logs', id);
};

/** Live query: one day's drinks, newest first — the first is the one "Undo" takes back. */
export const dayWaterQuery = (userId: string, date: string) =>
  db
    .select()
    .from(waterLogs)
    .where(and(eq(waterLogs.userId, userId), eq(waterLogs.date, date)))
    .orderBy(desc(waterLogs.createdAt), desc(waterLogs.id));

/** Live query: the drinks of a span of days ('YYYY-MM-DD', both ends in), for the reports. */
export const waterBetweenQuery = (userId: string, from: string, to: string) =>
  db
    .select({ date: waterLogs.date, ml: waterLogs.ml })
    .from(waterLogs)
    .where(and(eq(waterLogs.userId, userId), gte(waterLogs.date, from), lte(waterLogs.date, to)))
    .orderBy(asc(waterLogs.date));
