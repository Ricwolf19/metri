import { and, desc, eq, isNotNull } from 'drizzle-orm';

import { db } from '@/db/client';
import { bodyMeasurements, bodyMetrics } from '@/db/schema';

/**
 * Live query: the newest weigh-in — a reading that carries a weight — or no row.
 * Its weight prefills the quick weigh-in.
 */
export const lastWeighInQuery = (userId: string) =>
  db
    .select({ date: bodyMetrics.date, weightKg: bodyMetrics.weightKg })
    .from(bodyMetrics)
    .where(and(eq(bodyMetrics.userId, userId), isNotNull(bodyMetrics.weightKg)))
    .orderBy(desc(bodyMetrics.date))
    .limit(1);

/** Live query: the day of the newest tape reading, any site — the check-in's mark — or no row. */
export const lastTapeQuery = (userId: string) =>
  db
    .select({ date: bodyMeasurements.date })
    .from(bodyMeasurements)
    .where(eq(bodyMeasurements.userId, userId))
    .orderBy(desc(bodyMeasurements.date))
    .limit(1);
