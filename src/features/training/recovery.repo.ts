import { and, eq, gte, inArray } from 'drizzle-orm';

import { db } from '@/db/client';
import { exercises, setLogs, workoutLogs } from '@/db/schema';

import { localDateKey } from './dates';
import type { ExerciseMuscles } from './muscle-load';
import {
  muscleVolume,
  recoveryWarning,
  type RecentSession,
  type RecoveryWarning,
} from './recovery-warning';
import { splitPreview } from './session.repo';

/**
 * `recoveryWarning` for a split about to start, read from the database: the
 * week's planned sets of `workoutDayId` against the WORKING sets the lifter
 * logged in the sessions finished today or yesterday (the owner's, completed
 * only — what was trained, not what was planned). Calendar days, not hours: a
 * Monday evening and a Wednesday morning have Tuesday's rest between them.
 */
export const recoveryWarningFor = (
  userId: string,
  workoutDayId: string,
  weekNumber: number,
  now: Date = new Date(),
): RecoveryWarning | null => {
  if (!userId) return null;
  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const logs = db
    .select({ id: workoutLogs.id, completedAt: workoutLogs.completedAt })
    .from(workoutLogs)
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        gte(workoutLogs.completedAt, startOfYesterday),
      ),
    )
    .all();
  if (!logs.length) return null;
  const sets = db
    .select({ logId: setLogs.workoutLogId, exerciseId: setLogs.exerciseId })
    .from(setLogs)
    .where(
      and(
        inArray(
          setLogs.workoutLogId,
          logs.map((l) => l.id),
        ),
        eq(setLogs.isWarmup, false),
      ),
    )
    .all();
  if (!sets.length) return null;
  // The locale only names the rows, which nothing here reads.
  const planned = splitPreview(workoutDayId, weekNumber, 'en');
  if (!planned.length) return null;

  const ids = [...new Set([...planned.map((r) => r.exerciseId), ...sets.map((s) => s.exerciseId)])];
  const index = new Map<string, ExerciseMuscles>(
    db
      .select({
        id: exercises.id,
        primary: exercises.primaryMuscles,
        secondary: exercises.secondaryMuscles,
        category: exercises.category,
      })
      .from(exercises)
      .where(inArray(exercises.id, ids))
      .all()
      .map(({ id, ...muscles }) => [id, muscles]),
  );

  const day = muscleVolume(
    planned.map((row) => ({
      muscles: index.get(row.exerciseId),
      sets: row.groups.reduce((n, g) => n + g.sets, 0),
    })),
  );
  const today = localDateKey(now);
  const recent = logs.map((log): RecentSession => {
    const counts = new Map<string, number>();
    for (const s of sets) {
      if (s.logId === log.id) counts.set(s.exerciseId, (counts.get(s.exerciseId) ?? 0) + 1);
    }
    return {
      daysAgo: log.completedAt && localDateKey(log.completedAt) >= today ? 0 : 1,
      volume: muscleVolume([...counts].map(([id, n]) => ({ muscles: index.get(id), sets: n }))),
    };
  });
  return recoveryWarning(day, recent);
};
