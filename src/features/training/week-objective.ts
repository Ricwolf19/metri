import type { Routine, SetGroup } from '@/db/schema';
import type { TFunction } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';

import { groupIntensity, repsRange, routineDisplayName, weekPlanText } from './labels';
import { rowPlanOf } from './set-suggestion';
import { epleyFactor } from './strength';

/**
 * The week objective: one neutral line under "Last training" when a slot's
 * prescription differs from last week's — "This week RIR 2-3 (last week RIR
 * 3-4): add a little weight". It compares the PLAN only, so it can never
 * claim the lifter did better or worse. The direction words come from the
 * first row of each week (the load the lifter starts on) and show only when
 * the set-1 suggestion moves the same way: a plan asking for a little more is
 * no news when last week's sets already left the reserve this week asks for,
 * and the line must never contradict the hint under it. Pure.
 */

/** Last week's prescription for the slot (`previousWeekPlan`), and its phase when it is another one. */
export type PreviousWeek = {
  groups: SetGroup[];
  otherPhase: Pick<Routine, 'name' | 'orderIndex'> | null;
};

/** What changed, as the line words it: one aspect of a single group, or the whole plans. */
type ObjectiveDiff =
  | { kind: 'effort' | 'reps' | 'sets' | 'repsEffort'; now: SetGroup; then: SetGroup }
  | { kind: 'plan'; now: SetGroup[]; then: SetGroup[] };

type Direction = 'same' | 'aBitHeavier' | 'heavier' | 'aBitLighter' | 'lighter';

export type WeekObjective = {
  diff: ObjectiveDiff;
  otherPhase: PreviousWeek['otherPhase'];
  direction: Direction | null;
};

/** Under 1 % the plan keeps the weight; under 4 % (about a plate step and a half) it is "a little". */
const SAME_BAND = 0.01;
const LITTLE_BAND = 0.04;
/** The hint moved when it is this far off last time's first set. */
const HINT_BAND = 0.01;

const sameEffort = (a: SetGroup, b: SetGroup): boolean =>
  !!a.toFailure === !!b.toFailure &&
  (a.rirMin ?? null) === (b.rirMin ?? null) &&
  (a.rirMax ?? null) === (b.rirMax ?? null) &&
  (a.rpe ?? null) === (b.rpe ?? null) &&
  (a.percent1Rm ?? null) === (b.percent1Rm ?? null);

const sameReps = (a: SetGroup, b: SetGroup): boolean =>
  a.reps === b.reps && (a.repsMax ?? null) === (b.repsMax ?? null);

/** The group names an effort (what `groupIntensity` writes): failure, RIR, RPE or %1RM. */
const namesEffort = (g: SetGroup): boolean =>
  !!g.toFailure || g.rirMin != null || g.rirMax != null || g.rpe != null || g.percent1Rm != null;

const diffOf = (now: SetGroup[], then: SetGroup[]): ObjectiveDiff => {
  if (now.length === 1 && then.length === 1) {
    const [a] = now;
    const [b] = then;
    const sets = a.sets === b.sets;
    const reps = sameReps(a, b);
    const effort = sameEffort(a, b);
    // An effort only on one side has nothing to set beside the other: the whole plans then.
    const named = namesEffort(a) && namesEffort(b);
    if (sets && reps && !effort && named) return { kind: 'effort', now: a, then: b };
    if (sets && !reps && effort) return { kind: 'reps', now: a, then: b };
    if (!sets && reps && effort) return { kind: 'sets', now: a, then: b };
    if (sets && !reps && !effort && named) return { kind: 'repsEffort', now: a, then: b };
  }
  return { kind: 'plan', now, then };
};

/** How the plan moves the load the lifter starts on: the first row against last week's first row. */
const planDirection = (now: SetGroup, then: SetGroup): Direction | null => {
  const a = rowPlanOf(now);
  const b = rowPlanOf(then);
  let ratio: number;
  if (a.effort.kind === 'percent' && b.effort.kind === 'percent') {
    ratio = a.effort.value / b.effort.value;
  } else if (a.rirMid != null && b.rirMid != null) {
    // Fewer reps to failure is a heavier load for the same strength.
    ratio = epleyFactor(b.repsMid + b.rirMid) / epleyFactor(a.repsMid + a.rirMid);
  } else return null;
  const change = ratio - 1;
  if (Math.abs(change) < SAME_BAND) return 'same';
  if (Math.abs(change) < LITTLE_BAND) return change > 0 ? 'aBitHeavier' : 'aBitLighter';
  return change > 0 ? 'heavier' : 'lighter';
};

const sign = (d: Direction): number =>
  d === 'same' ? 0 : d === 'aBitHeavier' || d === 'heavier' ? 1 : -1;

/** The set-1 hint against last time's first set; null without both. */
const hintSign = (startHint: number | null, lastStart: number | null): number | null => {
  if (startHint == null || lastStart == null || !(lastStart > 0)) return null;
  if (startHint > lastStart * (1 + HINT_BAND)) return 1;
  if (startHint < lastStart * (1 - HINT_BAND)) return -1;
  return 0;
};

/**
 * The line for a slot this week, or null when there is no last week to read
 * or nothing changed on sets, reps and effort (a rest change is no objective).
 * `startHint` is the set-1 suggestion worked out from history alone (so the
 * line stays put all session); `lastStart` is last time's first set.
 */
export const weekObjective = (input: {
  now: SetGroup[];
  last: PreviousWeek | null;
  startHint: number | null;
  lastStart: number | null;
}): WeekObjective | null => {
  const { now, last, startHint, lastStart } = input;
  if (!last || !now.length || !last.groups.length) return null;
  const then = last.groups;
  const unchanged =
    now.length === then.length &&
    now.every((g, i) => g.sets === then[i].sets && sameReps(g, then[i]) && sameEffort(g, then[i]));
  if (unchanged) return null;
  const plan = planDirection(now[0], then[0]);
  const hint = hintSign(startHint, lastStart);
  return {
    diff: diffOf(now, then),
    otherPhase: last.otherPhase,
    direction: plan && (hint == null || hint === sign(plan)) ? plan : null,
  };
};

const DIRECTION_KEY: Record<Direction, TranslationKey> = {
  same: 'objective.same',
  aBitHeavier: 'objective.aBitHeavier',
  heavier: 'objective.heavier',
  aBitLighter: 'objective.aBitLighter',
  lighter: 'objective.lighter',
};

const sideTexts = (diff: ObjectiveDiff, t: TFunction): [string, string] => {
  const reps = (g: SetGroup) => t('training.target', { reps: repsRange(g) });
  const repsEffort = (g: SetGroup) =>
    t('training.targetEffort', { reps: repsRange(g), effort: groupIntensity(g, t) });
  switch (diff.kind) {
    case 'effort':
      return [groupIntensity(diff.now, t), groupIntensity(diff.then, t)];
    case 'reps':
      return [reps(diff.now), reps(diff.then)];
    case 'sets':
      return [
        t('stats.setsCount', { n: diff.now.sets }),
        t('stats.setsCount', { n: diff.then.sets }),
      ];
    case 'repsEffort':
      return [repsEffort(diff.now), repsEffort(diff.then)];
    case 'plan':
      return [weekPlanText(diff.now, t), weekPlanText(diff.then, t)];
  }
};

/** "This week RIR 2-3 (last week RIR 3-4): add a little weight". */
export const objectiveText = (objective: WeekObjective, t: TFunction): string => {
  const [now, then] = sideTexts(objective.diff, t);
  const diff = objective.otherPhase
    ? t('objective.diffPhase', { now, then, phase: routineDisplayName(objective.otherPhase, t) })
    : t('objective.diff', { now, then });
  return objective.direction
    ? t('objective.withDirection', { diff, direction: t(DIRECTION_KEY[objective.direction]) })
    : diff;
};
