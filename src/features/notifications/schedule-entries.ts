import type { EventConfig } from './events';

export type FiringEntry = { weekday: number; hour: number; minute: number };

/**
 * (weekday, time) tuples an event fires at: its time on each of its weekdays.
 * The config is stored JSON an older build may have written, so a weekday
 * outside 1–7 or a repeated one is dropped rather than scheduled.
 */
export const scheduleEntries = (cfg: EventConfig): FiringEntry[] =>
  [...new Set(cfg.weekdays)]
    .filter((weekday) => Number.isInteger(weekday) && weekday >= 1 && weekday <= 7)
    .sort((a, b) => a - b)
    .map((weekday) => ({ weekday, hour: cfg.hour, minute: cfg.minute }));

/** Last day a `monthly` event may land on: every month has it, so none is skipped. */
export const MONTH_DAY_MAX = 28;

/**
 * The day of the month a `monthly` event fires on. Stored JSON an older build
 * (or a hand edit) wrote may hold anything, so it is clamped to 1–28 and a value
 * that is not a whole number falls back to the 1st.
 */
export const monthDayOf = (cfg: Pick<EventConfig, 'monthDay'>): number =>
  Number.isInteger(cfg.monthDay) ? Math.min(MONTH_DAY_MAX, Math.max(1, cfg.monthDay)) : 1;

/** True when the entries collapse to one daily time (all 7 weekdays, same hour:minute). */
export const isDailyAtOneTime = (entries: readonly FiringEntry[]): boolean => {
  if (entries.length !== 7) return false;
  const [first] = entries;
  return (
    new Set(entries.map((e) => e.weekday)).size === 7 &&
    entries.every((e) => e.hour === first.hour && e.minute === first.minute)
  );
};

/**
 * A weekday chip tapped on a `weekly` event: on if it was off, off if it was on
 * — except the last day left, which stays: a reminder on no day is what the
 * event's own switch is for. Sorted, so the stored list reads in weekday order.
 */
export const toggleWeekday = (weekdays: readonly number[], weekday: number): number[] => {
  if (!weekdays.includes(weekday)) return [...weekdays, weekday].sort((a, b) => a - b);
  return weekdays.length > 1 ? weekdays.filter((d) => d !== weekday) : [...weekdays];
};
