import { useLiveQuery } from '@/db/useLiveQuery';
import { activeGoalQuery } from '@/features/body/body-goals.repo';
import { NOTIFICATION_EVENTS, type EventConfig } from '@/features/notifications/events';
import { settings } from '@/lib/storage';
import { useFocusRead } from '@/lib/useFocusRead';

import { checkInSchedule, dueStatus, weighInSchedule, type DueItem } from './due';
import { lastTapeQuery, lastWeighInQuery } from './due.repo';

/** A reminder's config as the notifications screen stores it; null for an id the catalogue lost. */
const configOf = (id: string): EventConfig | null => {
  const event = NOTIFICATION_EVENTS.find((e) => e.id === id);
  return event ? settings.getEventConfig<EventConfig>(event.id, event.defaults) : null;
};

/** The two body reminders' days, re-read on each return (they are edited on another screen). */
const readReminders = () => ({
  weighIn: configOf('weigh-in'),
  measurements: configOf('measurements'),
});

/**
 * Where the weigh-in and the check-in stand on `today` (`due.ts`), weigh-in
 * first, for Home's banner and the Metrics body section alike. Live on the
 * readings, so a weigh-in saved anywhere settles it at once; `lastWeightKg` is
 * the newest weight, the quick weigh-in's prefill.
 */
export const useBodyDue = (
  userId: string,
  today: string,
): { items: DueItem[]; lastWeightKg: number | null } => {
  const reminders = useFocusRead(readReminders);
  // Deps: the user resolves after mount (`useLiveQuery`'s rule).
  const { data: goals } = useLiveQuery(activeGoalQuery(userId), [userId]);
  const { data: weighIns } = useLiveQuery(lastWeighInQuery(userId), [userId]);
  const { data: tapes } = useLiveQuery(lastTapeQuery(userId), [userId]);
  const goal = goals[0] ?? null;

  const weighIn = reminders.weighIn ? weighInSchedule(reminders.weighIn) : null;
  const checkIn = checkInSchedule({
    phase: goal,
    measurements: reminders.measurements ?? { enabled: false, monthDay: 1, timesPerMonth: 1 },
  });
  return {
    items: [
      { kind: 'weighIn', status: dueStatus(weighIn, weighIns[0]?.date ?? null, today) },
      { kind: 'checkIn', status: dueStatus(checkIn, tapes[0]?.date ?? null, today) },
    ],
    lastWeightKg: weighIns[0]?.weightKg ?? null,
  };
};
