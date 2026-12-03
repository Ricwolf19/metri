import { addDays } from '@/features/body/weekly';
import type { EventConfig } from '@/features/notifications/events';
import { monthDaysOf } from '@/features/notifications/schedule-entries';
import { dateFromKey, weekdayOf } from '@/features/training/dates';

/**
 * Whether the weigh-in and the check-in are owed today, and since when (owner's
 * call, 2026-12-03: "the weigh-in and the check-in need to be an important part
 * that we don't forget", for the fullest history possible). Pure: the days come
 * from the lifter's own settings, the readings from the body log, and every key
 * is a local 'YYYY-MM-DD'.
 */

/** The days a reading is asked for: weekdays (expo-numbered, 1 = Sun … 7 = Sat) or days of the month. */
export type DueSchedule =
  | { every: 'week'; weekdays: readonly number[]; from?: string }
  | { every: 'month'; days: readonly number[]; from?: string };

/**
 * - `off`: nothing asks for it (its reminder is off, no schedule).
 * - `ok`: every day asked for has a reading on or after it; `next` says when.
 * - `due`: owed today (today is the first day asked for since the last reading),
 *   or never logged at all (`last` null): the history starts now.
 * - `overdue`: a day asked for passed with no reading since; `since` is the first.
 */
type DueState = 'off' | 'ok' | 'due' | 'overdue';

export type DueStatus = {
  state: DueState;
  /** The day of the newest reading; null when there has never been one. */
  last: string | null;
  /** The first day asked for with no reading on or after it — today when due today; null otherwise. */
  since: string | null;
  /** The first day asked for after today; null with no schedule. */
  next: string | null;
};

export type DueKind = 'weighIn' | 'checkIn';

export type DueItem = { kind: DueKind; status: DueStatus };

/**
 * Every schedule asks within a month (a weekly one within 7 days, a monthly one —
 * days 1–28, which every month has — within 31): the farthest a search looks.
 */
const SEARCH_DAYS = 62;

const isAskedOn = (schedule: DueSchedule, day: string): boolean => {
  const date = dateFromKey(day);
  return schedule.every === 'week'
    ? schedule.weekdays.includes(weekdayOf(date))
    : schedule.days.includes(date.getDate());
};

/** The first day asked for in [from, to], or null. */
const firstAsked = (schedule: DueSchedule, from: string, to: string): string | null => {
  let day = from;
  for (let i = 0; i < SEARCH_DAYS && day <= to; i++, day = addDays(day, 1)) {
    if (isAskedOn(schedule, day)) return day;
  }
  return null;
};

const asksAtAll = (schedule: DueSchedule): boolean =>
  (schedule.every === 'week' ? schedule.weekdays : schedule.days).length > 0;

/**
 * Where a reading stands today. Each day asked for is settled by a reading on it
 * or after it (a Thursday weigh-in answers Wednesday's), so `since` is the first
 * day asked for after the last reading — never before the schedule's `from` (a
 * phase's check-in day counts from the phase's start, not from a tape read under
 * the monthly rhythm before it).
 */
export const dueStatus = (
  schedule: DueSchedule | null,
  last: string | null,
  today: string,
): DueStatus => {
  if (!schedule || !asksAtAll(schedule)) return { state: 'off', last, since: null, next: null };
  const next = firstAsked(schedule, addDays(today, 1), addDays(today, SEARCH_DAYS));
  // Never logged: the first reading is owed now, whatever the day.
  if (last == null) return { state: 'due', last, since: null, next };
  const after = addDays(last, 1);
  const start = schedule.from && schedule.from > after ? schedule.from : after;
  const since = firstAsked(schedule, start, today);
  if (since == null) return { state: 'ok', last, since: null, next };
  return { state: since === today ? 'due' : 'overdue', last, since, next };
};

/** Weekdays as stored JSON may hold them: only whole days 1–7, once each. */
const weekdaysOf = (days: readonly number[]): number[] =>
  [...new Set(days)].filter((day) => Number.isInteger(day) && day >= 1 && day <= 7);

/** The weigh-in reminder's days (`weigh-in`, weekly): no reminder, nothing asked. */
export const weighInSchedule = (
  cfg: Pick<EventConfig, 'enabled' | 'weekdays'>,
): DueSchedule | null =>
  cfg.enabled ? { every: 'week', weekdays: weekdaysOf(cfg.weekdays) } : null;

/**
 * The check-in's days: while a nutrition phase runs, its check-in weekday every
 * week from the phase's start ("same weekday, fasted, every week"); with none,
 * the body-measurements reminder's days of the month (`measurements`).
 */
export const checkInSchedule = (input: {
  phase: { checkinWeekday: number; startDate: string } | null;
  measurements: Pick<EventConfig, 'enabled' | 'monthDay' | 'timesPerMonth'>;
}): DueSchedule | null => {
  const { phase, measurements } = input;
  if (phase) {
    return { every: 'week', weekdays: weekdaysOf([phase.checkinWeekday]), from: phase.startDate };
  }
  return measurements.enabled ? { every: 'month', days: monthDaysOf(measurements) } : null;
};

/** Owed today: due or overdue, weigh-in first. */
export const owedItems = (items: readonly DueItem[]): DueItem[] =>
  items.filter((item) => item.status.state === 'due' || item.status.state === 'overdue');

/**
 * The one flow that settles everything owed: the check-in takes the scale and the
 * tape in one sitting, so any owed check-in opens it; a weigh-in alone opens the
 * quick weigh-in.
 */
export const settlingFlow = (owed: readonly DueItem[]): DueKind | null =>
  owed.some((item) => item.kind === 'checkIn') ? 'checkIn' : owed.length ? 'weighIn' : null;
