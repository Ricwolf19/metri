import { useRouter } from 'expo-router';

import type { Routine, UserProgram } from '@/db/schema';
import { useI18n } from '@/i18n';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { setEnrollmentPosition } from './enroll';
import { startWorkout } from './session.repo';

/**
 * Starting the split up next, the Train tab's way, for any screen that offers
 * its Play (Home): behind `<BlockingOverlay>` — the session writes a tree of
 * rows synchronously, and the overlay paints first so the tap never looks
 * ignored — the cursor moves onto the routine on screen if it was elsewhere,
 * the session opens and the workout screen is pushed. The caller renders the
 * overlay with `starting` and `onShow`.
 */
export const useStartSplit = (userId: string) => {
  const router = useRouter();
  const { locale } = useI18n();
  const blocking = useBlockingTask<'starting'>();

  /** `enrollment` and `routine` are the rows the tap was made on, not the live ones. */
  const start = (enrollment: UserProgram, routine: Routine, dayId: string) => {
    blocking.start('starting', () => {
      if (enrollment.currentRoutineId !== routine.id) {
        setEnrollmentPosition(enrollment.id, routine.id, enrollment.currentWeek);
      }
      const workout = startWorkout(userId, enrollment.id, dayId, enrollment.currentWeek, locale);
      router.push({ pathname: '/training/workout/[id]', params: { id: workout.id } });
    });
  };

  return { starting: blocking.busy !== null, onShow: blocking.onShow, start };
};
