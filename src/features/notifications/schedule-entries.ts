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

/** True when the entries collapse to one daily time (all 7 weekdays, same hour:minute). */
export const isDailyAtOneTime = (entries: readonly FiringEntry[]): boolean => {
  if (entries.length !== 7) return false;
  const [first] = entries;
  return (
    new Set(entries.map((e) => e.weekday)).size === 7 &&
    entries.every((e) => e.hour === first.hour && e.minute === first.minute)
  );
};
