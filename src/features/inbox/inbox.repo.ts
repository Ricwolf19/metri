import { and, desc, eq, isNotNull } from 'drizzle-orm';

import { db } from '@/db/client';
import { bodyMetrics, workoutDayExercises, workoutDays, workoutLogs } from '@/db/schema';
import { activeGoalQuery } from '@/features/body/body-goals.repo';
import { addDays } from '@/features/body/weekly';
import { entriesBetweenQuery } from '@/features/nutrition/food-log.repo';
import { localDateKey } from '@/features/training/dates';
import { activeEnrollmentQuery } from '@/features/training/enroll';
import { loadedSets, muscleIndex } from '@/features/training/stats.repo';
import { dayStartMs } from '@/lib/date';

import { UNDER_TRAINED_DAYS, type InboxInputs } from './rules';

/**
 * What the inbox's rules read, in one synchronous pass over the tables the
 * app already keeps — the same reads its screens make (`loadedSets`,
 * `activeGoalQuery`, `entriesBetweenQuery`), and nothing written. Local only:
 * the inbox never leaves the phone.
 */

/** The day the lifter's newest finished session ended, or null with none. */
const lastSessionOn = (userId: string): string | null => {
  const [row] = db
    .select({ at: workoutLogs.completedAt })
    .from(workoutLogs)
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        isNotNull(workoutLogs.completedAt),
      ),
    )
    .orderBy(desc(workoutLogs.completedAt))
    .limit(1)
    .all();
  return row?.at ? localDateKey(row.at) : null;
};

/** The day of the newest reading with a weight (a tape-only day is not a weigh-in). */
const lastWeighInOn = (userId: string): string | null =>
  db
    .select({ date: bodyMetrics.date })
    .from(bodyMetrics)
    .where(and(eq(bodyMetrics.userId, userId), isNotNull(bodyMetrics.weightKg)))
    .orderBy(desc(bodyMetrics.date))
    .limit(1)
    .all()[0]?.date ?? null;

/** The exercises a phase (an enrolled routine) plans, each once. */
const phaseExerciseIds = (routineId: string | null): string[] =>
  routineId
    ? db
        .selectDistinct({ id: workoutDayExercises.exerciseId })
        .from(workoutDayExercises)
        .innerJoin(workoutDays, eq(workoutDays.id, workoutDayExercises.workoutDayId))
        .where(eq(workoutDays.routineId, routineId))
        .all()
        .map((r) => r.id)
    : [];

/** Everything the rules need for `userId` on `today` ('YYYY-MM-DD'). */
export const inboxInputs = (userId: string, today: string): InboxInputs => {
  const [enrollment] = activeEnrollmentQuery(userId).all();
  const [goal] = activeGoalQuery(userId).all();
  return {
    today,
    program:
      enrollment?.status === 'active'
        ? {
            startedOn: localDateKey(enrollment.startedAt ?? enrollment.createdAt),
            weekdays: enrollment.trainingWeekdays ?? [],
            exerciseIds: phaseExerciseIds(enrollment.currentRoutineId),
          }
        : null,
    lastSessionOn: lastSessionOn(userId),
    sets: loadedSets(userId, new Date(dayStartMs(addDays(today, -UNDER_TRAINED_DAYS)))),
    index: muscleIndex(),
    phase: goal
      ? { startDate: goal.startDate, targetKcal: goal.targetKcal, proteinG: goal.proteinG }
      : null,
    food: entriesBetweenQuery(userId, addDays(today, -7), addDays(today, -1)).all(),
    lastWeighInOn: lastWeighInOn(userId),
  };
};
