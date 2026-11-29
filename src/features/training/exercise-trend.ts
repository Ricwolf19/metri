import { DAY_MS } from '@/lib/date';

import { mondayOf } from './dates';
import { setVolumeKg } from './load';
import { BASELINE_SESSIONS, seriesRecords, type ExerciseRecord } from './records';
import {
  bestStrength,
  comparable,
  NORMAL_VARIATION,
  recordEstimate,
  trendEstimate,
  type RatedSession,
  type RatedSet,
} from './strength';

/**
 * Per-exercise series for the trend card and the Metrics trend rows. Pure: the
 * history comes in rated (`rateSessions`, warm-ups already out), oldest first.
 * The stars are `records.ts`'s, read over the exercise's complete history —
 * the same star, for the same reason, as the summary and the share card. The
 * e1RM line is the app's one estimate (`recordEstimate`: the reps in reserve
 * count, at most 12 to failure and 3 in reserve), so a high-rep day or a set
 * far from failure reads null rather than inflating the line.
 */

export type ExerciseSessionPoint = {
  logId: string;
  /** When it finished, epoch ms — the chart's dates. */
  at: number;
  topKg: number;
  e1rmKg: number | null;
  /** The session's working volume, unrounded: every display rounds in its own unit. */
  volumeKg: number;
  sets: RatedSet[];
  /** The record this session set (`seriesRecords`), if any. */
  record: ExerciseRecord | null;
  /** One of the exercise's first sessions: its baseline, where no record can be set yet. */
  baseline: boolean;
};

/** Oldest first by start, then id: the order records are read in. */
const byStart = (a: RatedSession, b: RatedSession): number =>
  a.startedAt - b.startedAt || (a.logId < b.logId ? -1 : a.logId > b.logId ? 1 : 0);

export const buildExerciseSeries = (
  sessions: readonly RatedSession[],
  opts: { loadless: boolean },
): ExerciseSessionPoint[] => {
  const ordered = [...sessions].sort(byStart);
  const records = seriesRecords(ordered, opts);
  return ordered.map((s, i) => ({
    logId: s.logId,
    at: s.finishedAt,
    topKg: Math.max(0, ...s.sets.map((x) => x.weightKg)),
    e1rmKg: bestStrength(s.sets, recordEstimate, opts.loadless)?.s ?? null,
    // Unrounded: the card rounds once, in the unit it shows (`fromKgHalf`); whole
    // kg first read a lb gym's 100 × 20 as "1999.5 lb".
    volumeKg: s.sets.reduce((sum, x) => sum + setVolumeKg(x), 0),
    sets: s.sets,
    record: records[i],
    baseline: i < BASELINE_SESSIONS,
  }));
};

export const prEvents = (points: readonly ExerciseSessionPoint[]): ExerciseSessionPoint[] =>
  points.filter((p) => p.record);

/** The heaviest set across every session; at equal weight the one with more reps. */
export const bestSetOf = (points: readonly ExerciseSessionPoint[]): RatedSet | null =>
  points
    .flatMap((p) => p.sets)
    .reduce<RatedSet | null>(
      (best, s) =>
        !best || s.weightKg > best.weightKg || (s.weightKg === best.weightKg && s.reps > best.reps)
          ? s
          : best,
      null,
    );

export type Improvement = {
  exerciseId: string;
  firstE1rmKg: number;
  lastE1rmKg: number;
  deltaKg: number;
  deltaPct: number;
  sessions: number;
};

/**
 * Exercises whose estimate rose inside the window, best delta first. The
 * current read is the best of the LAST two sessions (`trendEstimate`) and the
 * baseline the best of the FIRST two at comparable sets (±3 reps to failure,
 * ±2 in reserve, rated with rated), so one bad day at either end does not
 * decide the ranking and a rep-range change is not read as strength. Sessions
 * without an estimate do not count toward `minSessions`; a rise under
 * `NORMAL_VARIATION` is the day, not an improvement.
 */
export const mostImproved = (
  byExercise: ReadonlyMap<string, readonly RatedSession[]>,
  opts: {
    windowDays: number;
    minSessions: number;
    now: number;
    loadless: (exerciseId: string) => boolean;
  },
): Improvement[] => {
  const since = opts.now - opts.windowDays * DAY_MS;
  const out: Improvement[] = [];
  for (const [exerciseId, sessions] of byExercise) {
    const loadless = opts.loadless(exerciseId);
    const rated = [...sessions]
      .sort(byStart)
      .filter(
        (s) => s.finishedAt >= since && bestStrength(s.sets, trendEstimate, loadless) != null,
      );
    if (rated.length < opts.minSessions) continue;
    const last = bestStrength(
      rated.slice(-2).flatMap((s) => s.sets),
      trendEstimate,
      loadless,
    );
    if (!last) continue;
    const first = bestStrength(
      rated
        .slice(0, 2)
        .flatMap((s) => s.sets)
        .filter((set) => comparable(set, last)),
      trendEstimate,
      loadless,
    );
    if (!first || first.s <= 0) continue;
    const deltaKg = last.s - first.s;
    if (last.s / first.s - 1 < NORMAL_VARIATION) continue;
    out.push({
      exerciseId,
      firstE1rmKg: first.s,
      lastE1rmKg: last.s,
      deltaKg,
      deltaPct: (deltaKg / first.s) * 100,
      sessions: rated.length,
    });
  }
  return out.sort((a, b) => b.deltaPct - a.deltaPct);
};

export type ActiveExercise = { exerciseId: string; sessions: number; lastAt: number };

/** Exercises trained inside the window, most recently trained first. */
export const activeExercises = (
  byExercise: ReadonlyMap<string, readonly RatedSession[]>,
  opts: { windowDays: number; now: number },
): ActiveExercise[] => {
  const since = opts.now - opts.windowDays * DAY_MS;
  return [...byExercise.entries()]
    .map(([exerciseId, sessions]) => {
      const recent = sessions.filter((s) => s.finishedAt >= since);
      return {
        exerciseId,
        sessions: recent.length,
        lastAt: Math.max(0, ...recent.map((s) => s.finishedAt)),
      };
    })
    .filter((x) => x.sessions > 0)
    .sort((a, b) => b.lastAt - a.lastAt);
};

export type WeekTop = {
  /** Local Monday 00:00 of the week, epoch ms. */
  weekStart: number;
  topKg: number;
  sessions: number;
};

/**
 * The heaviest set of each trained week, oldest first, at most `weeks` of
 * them: the week-to-week read the chart by session hides when a lift is
 * trained twice one week and once the next. Weeks with nothing logged are
 * left out rather than drawn as zero.
 */
export const weeklyTops = (
  points: readonly ExerciseSessionPoint[],
  opts: { weeks: number },
): WeekTop[] => {
  const byWeek = new Map<number, WeekTop>();
  for (const p of points) {
    const weekStart = mondayOf(new Date(p.at)).getTime();
    const week = byWeek.get(weekStart);
    if (week) {
      week.topKg = Math.max(week.topKg, p.topKg);
      week.sessions += 1;
    } else byWeek.set(weekStart, { weekStart, topKg: p.topKg, sessions: 1 });
  }
  return [...byWeek.values()].sort((a, b) => a.weekStart - b.weekStart).slice(-opts.weeks);
};
