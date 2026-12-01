import { useMMKVString } from 'react-native-mmkv';

import { parseJson } from '@/lib/safe-json';
import { SettingKeys, storage } from '@/lib/storage';

/**
 * Copy frozen at rest start so a headless "+30 s" can redraw the notification
 * without i18n. The next-set lines come from the session record; this is only
 * what the rest itself adds.
 */
type RestCopy = {
  restingTitle: string;
  overTitle: string;
  skipLabel: string;
  /** The Skip action once the rest is over ("Ready"); falls back to `skipLabel`. */
  readyLabel?: string;
  plus30Label: string;
  plus60Label: string;
};

/** The one in-flight rest, or nothing. Survives leaving the screen and the process. */
export type ActiveRest = {
  workoutId: string;
  slotId: string;
  startedAt: number;
  endsAt: number;
  copy: RestCopy;
};

/**
 * The longest the countdown ever reads, in seconds (owner's call, 2026-12-01: a
 * longer rest is a new rest). A plan's longer rest starts here and "+" never
 * takes it past. Held where the end is set — `startRest` through
 * `cappedRestEnd`, `extendRest` through `shiftRestEnd` — so the notification's
 * "+30 s" / "+1 min" obey it like the screen's chips, and the docked
 * countdown's slot is sized for this reading ("5:00").
 */
export const MAX_REST_SECONDS = 300;
const MAX_REST_MS = MAX_REST_SECONDS * 1000;

/** Where a rest starting at `startedAt` that asks to end at `endsAt` really ends. */
export const cappedRestEnd = (startedAt: number, endsAt: number): number =>
  Math.min(endsAt, startedAt + MAX_REST_MS);

/**
 * Where the rest ends after shifting it by `seconds` (negative shortens it). A
 * rest that already ended restarts from `now`, so "+30 s" on a ringing alarm
 * always buys 30 s. Never more than `MAX_REST_SECONDS` from `now` — though a
 * "+" never shortens a rest that already sat above the cap (one started by an
 * older build). Returns null when the shift lands at or before `now`: the rest
 * is over and the caller ends it rather than ringing the lifter's own tap.
 */
export const shiftRestEnd = (endsAt: number, now: number, seconds: number): number | null => {
  const shifted = Math.max(endsAt, now) + seconds * 1000;
  const next = Math.min(shifted, Math.max(endsAt, now + MAX_REST_MS));
  return next > now ? next : null;
};

/**
 * What is left of the rest, 0–1, for the docked timer's progress line: the
 * seconds remaining over the rest's whole length — `startedAt` to `endsAt`, so
 * a shortcut that moves the end re-reads the line against the new length.
 */
export const restLeft = (startedAt: number, endsAt: number, remaining: number): number => {
  const length = (endsAt - startedAt) / 1000;
  if (length <= 0 || remaining <= 0) return 0;
  return Math.min(1, remaining / length);
};

const parse = (raw: string | undefined): ActiveRest | null =>
  parseJson<ActiveRest | null>(raw, null);

export const restState = {
  get(): ActiveRest | null {
    return parse(storage.getString(SettingKeys.activeRest));
  },
  set(rest: ActiveRest) {
    storage.set(SettingKeys.activeRest, JSON.stringify(rest));
  },
  clear() {
    storage.remove(SettingKeys.activeRest);
  },
};

/** Reactive view of the active rest (MMKV hook). */
export const useActiveRest = (): ActiveRest | null => {
  const [raw] = useMMKVString(SettingKeys.activeRest, storage);
  return parse(raw);
};
