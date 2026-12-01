import { nextPendingSplit, type ScheduledDay } from '@/features/training/schedule';

/**
 * What Home's training section shows: the session under way (Continue), the
 * split up next (Start), a week with every split done, or no program at all.
 */
export type NextTraining<T extends ScheduledDay> =
  | { kind: 'loading' }
  | { kind: 'open'; workoutId: string; day: T | null }
  | { kind: 'next'; day: T }
  | { kind: 'weekDone' }
  | { kind: 'none' };

type Input<T extends ScheduledDay> = {
  /** The enrollment query has answered (until then a missing program is unknown, not absent). */
  loaded: boolean;
  /** The session in progress, if any (`activeWorkoutQuery`). */
  openWorkout: { id: string; workoutDayId: string } | null;
  /** Whether a program is running. */
  enrolled: boolean;
  /** The current phase's splits. */
  days: readonly T[];
  /** The splits with a session this program week (`completedDaysQuery`). */
  resolved: ReadonlySet<string>;
};

/**
 * The Train tab's rule, read for Home: an open session wins over everything —
 * it is the one thing to go back to — and otherwise the split up next is
 * `nextPendingSplit`'s, the first in order without a session this week,
 * whatever its weekday says.
 */
export const nextTraining = <T extends ScheduledDay>({
  loaded,
  openWorkout,
  enrolled,
  days,
  resolved,
}: Input<T>): NextTraining<T> => {
  if (openWorkout) {
    return {
      kind: 'open',
      workoutId: openWorkout.id,
      day: days.find((d) => d.id === openWorkout.workoutDayId) ?? null,
    };
  }
  if (!loaded) return { kind: 'loading' };
  if (!enrolled) return { kind: 'none' };
  const day = nextPendingSplit(days, resolved);
  return day ? { kind: 'next', day } : { kind: 'weekDone' };
};
