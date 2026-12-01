import { useMemo } from 'react';

import type { EffortMode, Equipment, PlannedSlot, SetLog } from '@/db/schema';
import type { Units } from '@/lib/storage';

import type { SuggestionLine } from './components/SetSuggestionLine';
import { dumbbellRack } from './dumbbell-rack';
import type { LoadDetail, RowInputMode, StackDetail } from './load';
import { loadLadder } from './load-rounding';
import type { MuscleIndex } from './muscle-load';
import { isSameWeightCue } from './programs/badge-copy';
import type { SetRow } from './set-rows';
import { rowPlans, suggestSet, type RowPlan, type SuggestionHistory } from './set-suggestion';
import { DEFAULT_REST } from './slot-draft';
import { isLoadless, rateSets, type RatedSet } from './strength';
import { suggestionHistory } from './strength.repo';
import { weekObjective, type PreviousWeek, type WeekObjective } from './week-objective';

type SetSuggestionInput = {
  userId: string;
  /** The slot on the card: its exercise, its prescription and its planned rest. */
  planned: Pick<PlannedSlot, 'exerciseId' | 'setGroups' | 'restSeconds'>;
  /** The slot's cues as the card shows them (`sessionBadges`): a same-weight cue holds set 1's weight. */
  badges: readonly string[];
  /** When the session began: the history read stops before it. */
  sessionStartedAt: Date;
  /** What each exercise trains (`muscleIndex`), read once by the screen: the history's `prior`. */
  muscles: MuscleIndex;
  /** The exercise's working sets this session, oldest first. */
  working: readonly SetLog[];
  /** The card's rows (`setRows`): the row each logged set fills… */
  model: readonly SetRow<SetLog>[];
  /** …and the live one; null once every row is settled. */
  liveIndex: number | null;
  /** Earlier sets this session on the exercise's muscle groups (`priorSharedSets`). */
  priorShared: number;
  equipment: Equipment | null;
  /** What the live row's number means (`rowInputMode`): the loads it can make follow from it. */
  inputMode: RowInputMode;
  /** A pin stack the lifter has described: its pins are the loads. */
  stack: StackDetail | null;
  /** The exercise's saved load: a machine re-chosen (plates ↔ stack) reads only its own history. */
  savedLoad: LoadDetail | null;
  /** The equipment unit: what the gym's plates, rack and pins are counted in. */
  unit: Units;
  effortMode: EffortMode;
  /** What the slot asked last week (`previousWeekPlan`). */
  previousWeek: PreviousWeek | null;
  /**
   * The suggestion is on for this session (`useSuggestionSetting`: a custom
   * program whose switch is on). Off, no history is read, no row has a hint and
   * the week objective names the plans without a direction.
   */
  enabled: boolean;
};

/** What an off suggestion reads: nothing. */
const NO_HISTORY: SuggestionHistory = { sessions: [], lastEver: null };

type SetSuggestionResult = {
  /**
   * The live row's hint, the plan it is for and the words it reads in; null
   * with no live row, or with the suggestion off.
   */
  live: SuggestionLine | null;
  /** The week objective line under "Last training"; null when the plan did not change. */
  objective: WeekObjective | null;
};

/**
 * The live row's set suggestion (`suggestSet`: a hint beside the row, never a
 * fill) and the week objective (`weekObjective`) for one exercise card. The
 * exercise's recent history is read once per lifter, exercise and session — a
 * sync read, like "Last training" — never per keystroke in the live row, and
 * never while the suggestion is off; everything else is derived from what the
 * card already holds.
 */
export const useSetSuggestion = ({
  userId,
  planned,
  badges,
  sessionStartedAt,
  muscles,
  working,
  model,
  liveIndex,
  priorShared,
  equipment,
  inputMode,
  stack,
  savedLoad,
  unit,
  effortMode,
  previousWeek,
  enabled,
}: SetSuggestionInput): SetSuggestionResult => {
  const startedAtMs = sessionStartedAt.getTime();
  const history = useMemo(
    () =>
      enabled
        ? suggestionHistory(userId, planned.exerciseId, new Date(startedAtMs), muscles)
        : NO_HISTORY,
    [enabled, userId, planned.exerciseId, startedAtMs, muscles],
  );
  const plans = rowPlans(planned.setGroups);
  // An extra row asks what the last planned row asked.
  const planAt = (i: number): RowPlan | null => plans[i] ?? plans[plans.length - 1] ?? null;
  const lastLogged = working[working.length - 1] ?? null;
  const anchorIndex = lastLogged ? model.findIndex((r) => r.logged?.id === lastLogged.id) : -1;
  const loads = loadLadder({ mode: inputMode, equipment, unit, rack: dumbbellRack(unit), stack });
  const suggestFor = (row: RowPlan, today: RatedSet[]) =>
    suggestSet({
      row,
      anchorRow: anchorIndex >= 0 ? planAt(anchorIndex) : null,
      anchorNumber: anchorIndex >= 0 ? anchorIndex + 1 : null,
      today,
      history,
      priorToday: priorShared,
      plannedRestSeconds: planned.restSeconds ?? DEFAULT_REST,
      loadless: isLoadless(equipment),
      sameWeightCue: badges.some(isSameWeightCue),
      // A machine re-chosen (plates ↔ stack) makes the old numbers another machine's.
      machineKind: equipment === 'machine' ? (savedLoad?.kind ?? null) : null,
      loads,
      now: startedAtMs,
    });
  const livePlan = enabled && liveIndex != null ? planAt(liveIndex) : null;
  const live = livePlan
    ? { suggestion: suggestFor(livePlan, rateSets(working)), row: livePlan, mode: effortMode }
    : null;
  // Set 1's hint from history alone: the objective's words show only when it agrees.
  const startHint = enabled && plans[0] ? suggestFor(plans[0], []) : null;
  const objective = weekObjective({
    now: planned.setGroups,
    last: previousWeek,
    startHint: startHint?.kind === 'load' ? startHint.weightKg : null,
    lastStart: history.sessions[0]?.sets[0]?.weightKg ?? null,
  });
  // The direction words ride on the suggestion: off, the line compares the plans alone.
  return { live, objective: objective && !enabled ? { ...objective, direction: null } : objective };
};
