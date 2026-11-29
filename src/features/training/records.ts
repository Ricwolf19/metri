import { recordEstimate, trendEstimate, type RatedSession, type RatedSet } from './strength';

/**
 * Records — one rule for the summary, the share card and the exercise page,
 * computed on read (never stored: correcting, deleting or importing a session
 * re-reads every later star). Pure.
 *
 * A record needs something NEW ON THE BAR: a set no earlier working set
 * matched on both weight and reps. It is the heaviest weight ever, or more
 * reps at a weight than ever at it or heavier — provided the reserve-adjusted
 * reps at that weight did not fall (80 × 9 to failure after 80 × 8 with 3
 * left is less, not more) — and it reads "best estimated max" when it is
 * also the strongest set ever by estimate: its own estimate may claim a max
 * (`recordEstimate`: ≤ 12 reps to failure, ≤ 3 in reserve) and beats every
 * earlier set's reading (`trendEstimate`, which also counts the sets too far
 * out to claim one — 60 × 10 with 3 left reads stronger than 60 × 11 with 1,
 * and comparing only the claimable ones let the weaker set "beat" nothing).
 * A better effort rating alone is never a record, an exercise's first two
 * sessions are its baseline, and there are no volume records: they reward
 * doing more, not lifting more.
 */

/** An exercise's first sessions set its baseline: records start after them. */
export const BASELINE_SESSIONS = 2;

type RecordKind = 'e1rm' | 'weight' | 'reps';

export type ExerciseRecord = {
  kind: RecordKind;
  /** The record set. */
  weightKg: number;
  reps: number;
  /** Its estimated max (`recordEstimate`), when it gives one. */
  e1rmKg: number | null;
};

/** Two weights this close are the same weight (a lb plate stored in kg). */
const EPS = 0.01;
/** An estimate must beat the old best by more than float noise. */
const E1RM_MARGIN = 1.001;

/** What the earlier sessions hold, folded once so a series reads them incrementally. */
type Past = {
  sets: RatedSet[];
  sessions: number;
  heaviest: number;
  /** The strongest earlier reading (`trendEstimate`): what a "best estimated max" must beat. */
  strongest: number;
};

const NO_PAST: Past = {
  sets: [],
  sessions: 0,
  heaviest: Number.NEGATIVE_INFINITY,
  strongest: Number.NEGATIVE_INFINITY,
};

const withSession = (past: Past, session: RatedSession, loadless: boolean): Past => ({
  sets: [...past.sets, ...session.sets],
  sessions: past.sessions + 1,
  heaviest: Math.max(past.heaviest, ...session.sets.map((s) => s.weightKg)),
  strongest: Math.max(
    past.strongest,
    ...session.sets.map((s) => trendEstimate(s, loadless) ?? Number.NEGATIVE_INFINITY),
  ),
});

/** Heaviest first, then more reps: how a weight or a reps record is chosen within a session. */
const heavier = (a: ExerciseRecord, b: ExerciseRecord): boolean =>
  a.weightKg > b.weightKg || (a.weightKg === b.weightKg && a.reps > b.reps);

const recordAgainst = (
  past: Past,
  session: RatedSession,
  loadless: boolean,
): ExerciseRecord | null => {
  if (past.sessions < BASELINE_SESSIONS) return null;
  let e1rm: ExerciseRecord | null = null;
  let weight: ExerciseRecord | null = null;
  let reps: ExerciseRecord | null = null;
  for (const x of session.sets) {
    const newOnBar = !past.sets.some((y) => y.weightKg >= x.weightKg - EPS && y.reps >= x.reps);
    if (!newOnBar) continue;
    const estimate = recordEstimate(x, loadless);
    const found: ExerciseRecord = {
      kind: 'weight',
      weightKg: x.weightKg,
      reps: x.reps,
      e1rmKg: estimate,
    };
    if (estimate != null && estimate > past.strongest * E1RM_MARGIN) {
      if (!e1rm || estimate > (e1rm.e1rmKg ?? 0)) e1rm = { ...found, kind: 'e1rm' };
    }
    const isWeight = x.weightKg > 0 && x.weightKg > past.heaviest + EPS;
    if (isWeight) {
      if (!weight || heavier(found, weight)) weight = found;
      continue;
    }
    const atWeight = past.sets.filter((y) => Math.abs(y.weightKg - x.weightKg) <= EPS);
    if (atWeight.length && x.n >= Math.max(...atWeight.map((y) => y.n))) {
      const asReps: ExerciseRecord = { ...found, kind: 'reps' };
      if (!reps || heavier(asReps, reps)) reps = asReps;
    }
  }
  return e1rm ?? weight ?? reps;
};

/**
 * The record a session set, against every earlier session of the exercise
 * (`before`: the owner's completed ones, by start then id) — or null: in the
 * baseline, or nothing new on the bar. One set per session: the best
 * estimated max, else the heaviest weight, else the most reps (heaviest).
 * Loadless kit (body weight) never reads an estimate.
 */
export const sessionRecord = (
  before: readonly RatedSession[],
  session: RatedSession,
  opts: { loadless: boolean },
): ExerciseRecord | null =>
  recordAgainst(
    before.reduce((past, s) => withSession(past, s, opts.loadless), NO_PAST),
    session,
    opts.loadless,
  );

/**
 * Every session's record, oldest first — `sessionRecord` of each against the
 * ones before it, so the list must be the exercise's complete history.
 */
export const seriesRecords = (
  sessions: readonly RatedSession[],
  opts: { loadless: boolean },
): (ExerciseRecord | null)[] => {
  let past = NO_PAST;
  return sessions.map((session) => {
    const record = recordAgainst(past, session, opts.loadless);
    past = withSession(past, session, opts.loadless);
    return record;
  });
};
