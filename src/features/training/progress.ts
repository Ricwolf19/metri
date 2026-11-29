import { DAY_MS } from '@/lib/date';

import {
  bestStrength,
  comparable,
  NORMAL_VARIATION,
  trendEstimate,
  type RatedSession,
  type Strength,
} from './strength';

/**
 * Progress is medium-term: a session's best estimate against where the lifter
 * was a month or so ago — the MEDIAN of the exercise's comparable sessions of
 * the 8 weeks before — never against last time alone, which differs from
 * this time by the day (a trained max moves ~3 % from one session to the
 * next). Under `NORMAL_VARIATION` it is the day, not progress, and nothing
 * here ever names a drop. Pure.
 */

/** How far back the comparison reads. */
const WINDOW_DAYS = 56;
/** At least this many comparable sessions… */
const MIN_SESSIONS = 3;
/** …the oldest at least this far back: the learning weeks of a new exercise are not strength. */
const MIN_REACH_DAYS = 21;

export type Progress = {
  /** The session against the median, as a fraction (0.04 = +4 %); at least `NORMAL_VARIATION`. */
  gain: number;
  baseline: number;
  current: Strength;
  /** How many sessions the median was taken over. */
  sessions: number;
};

export const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * The session's progress, or null: no estimate today, too few comparable
 * sessions, not reaching back far enough, or a change inside normal
 * variation. Each earlier session in the window counts by its best set
 * COMPARABLE with today's best (`comparable`: ±3 reps to failure, ±2 in
 * reserve, rated with rated) — a test week to failure never "progresses"
 * against RIR-3 weeks merely because rated sets under-call their reserve, and
 * a deload falls out by the same rule.
 */
export const progressOf = (
  before: readonly RatedSession[],
  session: RatedSession,
  opts: { loadless: boolean },
): Progress | null => {
  const current = bestStrength(session.sets, trendEstimate, opts.loadless);
  if (!current) return null;
  const from = session.startedAt - WINDOW_DAYS * DAY_MS;
  const readings = before
    .filter((s) => s.startedAt >= from && s.startedAt < session.startedAt)
    .flatMap((s) => {
      const like = s.sets.filter((set) => comparable(set, current));
      const best = bestStrength(like, trendEstimate, opts.loadless);
      return best ? [{ at: s.startedAt, s: best.s }] : [];
    });
  if (readings.length < MIN_SESSIONS) return null;
  if (Math.min(...readings.map((r) => r.at)) > session.startedAt - MIN_REACH_DAYS * DAY_MS)
    return null;
  const baseline = median(readings.map((r) => r.s));
  const gain = current.s / baseline - 1;
  return gain >= NORMAL_VARIATION ? { gain, baseline, current, sessions: readings.length } : null;
};
