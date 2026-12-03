import { useRouter } from 'expo-router';

import { useDialog } from '@/components/ui';
import type { Routine, UserProgram } from '@/db/schema';
import { useI18n, useT } from '@/i18n';
import { captureError } from '@/lib/telemetry';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { setEnrollmentPosition } from './enroll';
import { recoveryWarningText, type RecoveryWarning } from './recovery-warning';
import { recoveryWarningFor } from './recovery.repo';
import { startWorkout } from './session.repo';

/**
 * Starting a split of the week, the Train tab's way, for any screen that offers
 * its Play (Home): behind `<BlockingOverlay>` — the session writes a tree of
 * rows synchronously, and the overlay paints first so the tap never looks
 * ignored — the cursor moves onto the routine on screen if it was elsewhere,
 * the session opens and the workout screen is pushed. The caller renders the
 * overlay with `starting` and `onShow`.
 *
 * Any split may start, the one up next or another trained in its place (a
 * swap: the session counts for its own split and the one it jumped stays up
 * next). Whichever it is, a split whose muscles had no rest day since they
 * were trained asks first (`recoveryWarning`): "Start anyway" or Cancel, never
 * a block.
 */
export const useStartSplit = (userId: string) => {
  const router = useRouter();
  const t = useT();
  const { locale } = useI18n();
  const dialog = useDialog();
  const blocking = useBlockingTask<'starting'>();

  /**
   * `enrollment` and `routine` are the rows the tap was made on, not the live
   * ones. `onGo` runs as the start goes ahead, after the warning if one was
   * asked — a sheet the tap came from closes then, and stays up on Cancel.
   */
  const start = (
    enrollment: UserProgram,
    routine: Routine,
    dayId: string,
    options?: { onGo?: () => void },
  ) => {
    const go = () => {
      options?.onGo?.();
      blocking.start('starting', () => {
        if (enrollment.currentRoutineId !== routine.id) {
          setEnrollmentPosition(enrollment.id, routine.id, enrollment.currentWeek);
        }
        const workout = startWorkout(userId, enrollment.id, dayId, enrollment.currentWeek, locale);
        router.push({ pathname: '/training/workout/[id]', params: { id: workout.id } });
      });
    };
    let warning: RecoveryWarning | null = null;
    try {
      warning = recoveryWarningFor(userId, dayId, enrollment.currentWeek);
    } catch (e) {
      // A hint that failed to read must never stand between the lifter and the session.
      captureError(e);
    }
    if (!warning) {
      go();
      return;
    }
    dialog.confirm({
      title: t('swapDay.warnTitle'),
      message: recoveryWarningText(warning, t, locale),
      confirmLabel: t('swapDay.startAnyway'),
      onConfirm: go,
    });
  };

  return { starting: blocking.busy !== null, onShow: blocking.onShow, start };
};
