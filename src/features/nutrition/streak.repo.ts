import { and, eq, gte, lte } from 'drizzle-orm';

import { db } from '@/db/client';
import { foodLogs } from '@/db/schema';

/** Live query: each day food was logged between `from` and `to` ('YYYY-MM-DD', both in), once. */
export const loggedDaysQuery = (userId: string, from: string, to: string) =>
  db
    .selectDistinct({ date: foodLogs.date })
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, userId), gte(foodLogs.date, from), lte(foodLogs.date, to)));
