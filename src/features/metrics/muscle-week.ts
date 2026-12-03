import type { MuscleDetail } from '@/features/training/components/MuscleDetailSheet';
import { dateFromKey, mondayOf } from '@/features/training/dates';
import {
  headShares,
  WEEKLY_SET_TARGET,
  type LoadedSet,
  type MuscleBalance,
  type MuscleFatigue,
  type MuscleIndex,
  type MuscleStrength,
} from '@/features/training/muscle-load';
import type { MuscleHead } from '@/features/training/muscles';

/**
 * The numbers behind the Metrics tab's muscles: this week's sets per muscle
 * against the weekly target, where they sit on a bar, and the drilldown a
 * tapped muscle opens. Pure — the section passes the sets it read.
 */

/** Local midnight of the Monday that starts `todayKey`'s week, in epoch ms. */
export const weekStartMs = (todayKey: string): number => mondayOf(dateFromKey(todayKey)).getTime();

/**
 * The working sets logged since this week's Monday. Through `muscleBalance`
 * they are counted per head the body map's one way (`headShares`: a primary
 * mover a set, a secondary half) against `WEEKLY_SET_TARGET`, so the week's
 * bars and the map's balance cannot disagree.
 */
export const setsThisWeek = (sets: readonly LoadedSet[], todayKey: string): LoadedSet[] => {
  const from = weekStartMs(todayKey);
  return sets.filter((s) => s.at >= from);
};

/**
 * The sets a full bar stands for: half again past the target's top, so the
 * band sits in the middle third of every bar and a muscle past it still shows
 * by how much before the bar runs out.
 */
const WEEK_BAR_MAX = WEEKLY_SET_TARGET.max * 1.5;

/** How much of the bar `sets` fills, 0–1. */
export const barShare = (sets: number): number => Math.min(1, Math.max(0, sets / WEEK_BAR_MAX));

/** Where the target band starts and ends along the bar, 0–1. */
export const TARGET_BAND = {
  start: barShare(WEEKLY_SET_TARGET.min),
  end: barShare(WEEKLY_SET_TARGET.max),
} as const;

/**
 * Per-head drilldown: the balance it was tapped from, the fatigue and recency
 * of the window behind the map, and the exercises behind the counted sets,
 * most sets first. Each exercise counts its WEIGHTED share (`headShares`: a
 * set is 1 for a primary mover, ½ for a secondary), so the list sums to the bar:
 * four squat sets read 2 on the adductors, as the bar counts them, never 4.
 * One builder for the map and the week's bars, so a muscle reads the same
 * wherever it was opened from.
 */
export const muscleDetails = ({
  balance,
  fatigue,
  strength,
  counted,
  index,
  names,
}: {
  balance: readonly MuscleBalance[];
  fatigue: readonly MuscleFatigue[];
  strength: readonly MuscleStrength[];
  /** The sets `balance` counted. */
  counted: readonly LoadedSet[];
  index: MuscleIndex;
  names: ReadonlyMap<string, string>;
}): Map<MuscleHead, MuscleDetail> => {
  const perHead = new Map<MuscleHead, Map<string, number>>();
  for (const set of counted) {
    // Same attribution the bars and the fills use — one rule, so none can disagree.
    for (const [head, share] of headShares(index.get(set.exerciseId))) {
      const byExercise = perHead.get(head) ?? new Map<string, number>();
      byExercise.set(set.exerciseId, (byExercise.get(set.exerciseId) ?? 0) + share);
      perHead.set(head, byExercise);
    }
  }

  const fatigueOf = new Map(fatigue.map((f) => [f.head, f]));
  const strengthOf = new Map(strength.map((s) => [s.head, s]));
  const out = new Map<MuscleHead, MuscleDetail>();
  for (const b of balance) {
    const f = fatigueOf.get(b.head);
    const s = strengthOf.get(b.head);
    if (!f || !s) continue;
    out.set(b.head, {
      balance: b,
      fatigue: f,
      strength: s,
      exercises: [...(perHead.get(b.head) ?? new Map<string, number>())]
        .map(([id, count]) => ({ id, name: names.get(id) ?? id, sets: count }))
        .sort((a, c) => c.sets - a.sets),
    });
  }
  return out;
};
