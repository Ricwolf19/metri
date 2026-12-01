import { describe, expect, it } from 'vitest';

import type { LoadDetail, SetGroup } from '@/db/schema';
import { lbToKg } from '@/features/bmr/calc';

import { loadLadder, type LoadLadder } from './load-rounding';
import { DEFAULT_DUMBBELL_RACK } from './plate-math';
import { PROGRAM_SEEDS } from './programs';
import {
  rowPlanOf,
  rowPlans,
  suggestionEnabled,
  suggestionOffered,
  suggestSet,
  type SuggestionHistory,
} from './set-suggestion';
import { rateSets, type RatedSession, type RatedSet } from './strength';

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 24, 18).getTime();

/** A set as `kg × reps`, with its effort (a number is the reserve, 'F' failure, none unrated). */
type Spec = [number, number, (number | 'F')?, { rest?: number; load?: LoadDetail }?];

const sets = (specs: Spec[], at = NOW): RatedSet[] =>
  rateSets(
    specs.map(([weightKg, reps, effort, extra]) => ({
      weightKg,
      reps,
      rir: typeof effort === 'number' ? effort : null,
      isFailure: effort === 'F',
      restBeforeSeconds: extra?.rest ?? null,
      load: extra?.load ?? null,
      createdAt: new Date(at),
    })),
  );

const session = (daysAgo: number, specs: Spec[], prior = 0): RatedSession => {
  const at = NOW - daysAgo * DAY;
  return { logId: `d${daysAgo}`, startedAt: at, finishedAt: at, sets: sets(specs, at), prior };
};

/** History newest first, as `suggestionHistory` hands it. */
const history = (...sessions: RatedSession[]): SuggestionHistory => ({
  sessions,
  lastEver: sessions[0]?.sets[0] ? { at: sessions[0].finishedAt, set: sessions[0].sets[0] } : null,
});

const BAR = loadLadder({
  mode: { mode: 'perSide', baseKg: 20, sides: 2 },
  equipment: 'barbell',
  unit: 'kg',
  rack: DEFAULT_DUMBBELL_RACK.kg,
  stack: null,
});

const plan = (group: Partial<SetGroup>) => rowPlanOf({ sets: 4, reps: 6, ...group });

const suggest = (input: {
  row: ReturnType<typeof rowPlanOf>;
  history?: SuggestionHistory;
  today?: Spec[];
  anchorRow?: ReturnType<typeof rowPlanOf> | null;
  loads?: LoadLadder;
  priorToday?: number;
  plannedRestSeconds?: number;
  loadless?: boolean;
  sameWeightCue?: boolean;
  machineKind?: LoadDetail['kind'] | null;
}) => {
  const today = sets(input.today ?? []);
  return suggestSet({
    row: input.row,
    anchorRow: input.anchorRow ?? (today.length ? input.row : null),
    anchorNumber: today.length || null,
    today,
    history: input.history ?? history(),
    priorToday: input.priorToday ?? 0,
    plannedRestSeconds: input.plannedRestSeconds ?? 180,
    loadless: input.loadless ?? false,
    sameWeightCue: input.sameWeightCue ?? false,
    machineKind: input.machineKind ?? null,
    loads: input.loads ?? BAR,
    now: NOW,
  });
};

// Owner's call, 2026-12-01: never on a built-in program, a switch on a custom one.
describe('where the suggestion shows', () => {
  const presets = PROGRAM_SEEDS.map((p) => p.id);

  it('is never offered on a built-in program, whatever is stored', () => {
    expect(presets).toEqual(expect.arrayContaining(['metri-foundations', 'metri-progression']));
    for (const id of presets) {
      expect(suggestionOffered(id)).toBe(false);
      expect(suggestionEnabled(presets, id)).toBe(false);
    }
  });

  it('is off on a custom program until its switch is on', () => {
    expect(suggestionOffered('my-program')).toBe(true);
    expect(suggestionEnabled([], 'my-program')).toBe(false);
    expect(suggestionEnabled(['other-program'], 'my-program')).toBe(false);
    expect(suggestionEnabled(['other-program', 'my-program'], 'my-program')).toBe(true);
  });

  it('is off in a session with no program', () => {
    for (const none of [null, undefined, '']) {
      expect(suggestionOffered(none)).toBe(false);
      expect(suggestionEnabled([''], none)).toBe(false);
    }
  });
});

describe('rowPlanOf', () => {
  it('aims at the middle of the target: reps and reserve', () => {
    expect(plan({ rirMin: 2, rirMax: 3 })).toMatchObject({ lo: 6, hi: 6, repsMid: 6, rirMid: 2.5 });
    expect(plan({ reps: 8, repsMax: 10, toFailure: true })).toMatchObject({
      lo: 8,
      hi: 10,
      repsMid: 9,
      rirMid: 0,
      effort: { kind: 'failure' },
    });
    // RPE 8 is RIR 2; a %1RM row and a row naming nothing aim at no reserve.
    expect(plan({ rpe: 8 })).toMatchObject({ rirMid: 2, effort: { kind: 'rpe', value: 8 } });
    expect(plan({ percent1Rm: 75 })).toMatchObject({ rirMid: null, effort: { kind: 'percent' } });
    expect(plan({})).toMatchObject({ rirMid: null, effort: { kind: 'none' } });
  });

  it('expands a prescription into one plan per planned row', () => {
    const rows = rowPlans([
      { sets: 1, reps: 6, toFailure: true },
      { sets: 3, reps: 6, rirMin: 3, rirMax: 4 },
    ]);
    expect(rows.map((r) => r.effort.kind)).toEqual(['failure', 'rir', 'rir', 'rir']);
  });
});

describe('set 1, from history', () => {
  const w2 = plan({ rirMin: 2, rirMax: 3 });

  it('keeps 90 when last week already left the reserve this week asks for', () => {
    // 90 × 6 with 3 left → S 117 → 91.2 kg at 8.5 to failure → 90 (92.5 is over 1 %).
    const s = suggest({ row: w2, history: history(session(7, [[90, 6, 3]])) });
    expect(s).toEqual({
      kind: 'load',
      weightKg: 90,
      reps: 6,
      basis: 'history',
      fromSet: null,
      rough: false,
    });
  });

  it('climbs to 92.5 when last week was easier than this week asks', () => {
    const s = suggest({ row: w2, history: history(session(7, [[90, 6, 4]])) });
    expect(s).toMatchObject({ kind: 'load', weightKg: 92.5, reps: 6 });
  });

  it("weights the 3 most recent comparable sessions by recency (phase 2's first week)", () => {
    // 4 @ RIR 3–4 after the last three weeks of phase 1 → 119.6 → 95.7 → 95.
    const s = suggest({
      row: plan({ reps: 4, rirMin: 3, rirMax: 4 }),
      history: history(
        session(7, [
          [100, 6, 'F'],
          [87.5, 6, 3, { rest: 180 }],
        ]),
        session(14, [[95, 6, 2]]),
        session(21, [[92.5, 6, 2]]),
        session(28, [[60, 6, 2]]),
      ),
    });
    expect(s).toMatchObject({ kind: 'load', weightKg: 95, reps: 4, basis: 'history' });
  });

  it('brings a later set back to fresh: the sets before it and their rests', () => {
    // Set 3 of last time, after two sets to failure with 120 s between them.
    const tired = session(7, [
      [100, 5, 'F'],
      [95, 5, 'F', { rest: 120 }],
      [90, 6, 3, { rest: 120 }],
    ]);
    const fresh = session(7, [[90, 6, 3]]);
    const row = plan({ rirMin: 2, rirMax: 3 });
    const fromTired = suggest({ row, history: history(tired), loads: exact });
    const fromFresh = suggest({ row, history: history(fresh), loads: exact });
    // Only set 3 is nearest the target (9 to failure vs 8.5): read as if 4 % + 4 % fresher.
    expect(fromTired.kind === 'load' && fromFresh.kind === 'load').toBe(true);
    if (fromTired.kind === 'load' && fromFresh.kind === 'load') {
      expect(fromTired.weightKg / fromFresh.weightKg).toBeCloseTo(1 / (0.96 * 0.96), 2);
    }
  });

  it('takes off for the work already done on the same muscles today, and adds it back for history', () => {
    const row = plan({ rirMin: 2, rirMax: 3 });
    const base = suggest({ row, history: history(session(7, [[90, 6, 3]])), loads: exact });
    const tiredToday = suggest({
      row,
      history: history(session(7, [[90, 6, 3]])),
      priorToday: 2,
      loads: exact,
    });
    const tiredThen = suggest({
      row,
      history: history(session(7, [[90, 6, 3]], 2)),
      loads: exact,
    });
    if (base.kind !== 'load' || tiredToday.kind !== 'load' || tiredThen.kind !== 'load') {
      throw new Error('expected loads');
    }
    expect(tiredToday.weightKg / base.weightKg).toBeCloseTo(0.97, 3);
    expect(tiredThen.weightKg / base.weightKg).toBeCloseTo(1 / 0.97, 3);
  });

  it('shades and labels rough what it has to extrapolate, and old evidence', () => {
    const row = plan({ rirMin: 2, rirMax: 3 });
    // 90 × 1 is 7.5 reps to failure off the target: shaded 4.5 %… capped at 5 %, rough.
    const far = suggest({ row, history: history(session(7, [[100, 1, 'F']])), loads: exact });
    expect(far).toMatchObject({ kind: 'load', rough: true });
    const near = suggest({ row, history: history(session(40, [[90, 6, 3]])) });
    expect(near).toMatchObject({ kind: 'load', weightKg: 90, rough: true });
  });

  it('says "start lighter" with only old history, and how to pick a start with none', () => {
    const row = plan({ reps: 8, rirMin: 2, rirMax: 2 });
    const long = session(200, [[80, 8, 2]]);
    expect(
      suggest({
        row,
        history: { sessions: [], lastEver: { at: long.finishedAt, set: long.sets[0] } },
      }),
    ).toEqual({ kind: 'stale', at: long.finishedAt, weightKg: 80, reps: 8 });
    expect(suggest({ row })).toEqual({ kind: 'firstTime', aboutReps: 11 });
    expect(suggest({ row: plan({ reps: 12, toFailure: true }) })).toEqual({
      kind: 'firstTime',
      aboutReps: 13,
    });
  });

  it("drops another machine's numbers: plates and a stack are not one machine", () => {
    const stack: LoadDetail = { kind: 'machine', baseKg: 0, incrementKg: 5, steps: 12 };
    const row = plan({ rirMin: 2, rirMax: 3 });
    const s = suggest({
      row,
      history: history(session(7, [[60, 6, 3, { load: stack }]])),
      machineKind: 'barbell',
    });
    expect(s).toEqual({ kind: 'firstTime', aboutReps: 10 });
  });

  it('reads an RPE row as its reserve: RPE 8 is RIR 2', () => {
    const rpe = suggest({ row: plan({ rpe: 8 }), history: history(session(7, [[90, 6, 3]])) });
    const rir = suggest({
      row: plan({ rirMin: 2, rirMax: 2 }),
      history: history(session(7, [[90, 6, 3]])),
    });
    expect(rpe).toEqual(rir);
  });
});

/** A ladder of every 0.01 kg: the arithmetic, unrounded. */
const exact: LoadLadder = {
  roundDown: (kg) => Math.floor(kg * 100) / 100,
  stepUp: (kg) => kg + 0.01,
  stepDown: (kg) => kg - 0.01,
  lightestKg: 0,
};

describe('set 2 on, from today', () => {
  it("solves a back-off from the top set just logged (Progression's week 4)", () => {
    // 100 × 6 to failure, 180 s: S 120 × 0.97 = 116.4 → 88.4 at 9.5 to failure → 87.5.
    const s = suggest({
      row: plan({ sets: 3, rirMin: 3, rirMax: 4 }),
      anchorRow: plan({ sets: 1, toFailure: true }),
      today: [[100, 6, 'F']],
      plannedRestSeconds: 180,
    });
    expect(s).toEqual({
      kind: 'load',
      weightKg: 87.5,
      reps: 6,
      basis: 'today',
      fromSet: 1,
      rough: false,
    });
  });

  it('keeps the weight while straight sets stay on target', () => {
    const row = plan({ rirMin: 2, rirMax: 3 });
    expect(suggest({ row, today: [[90, 6, 2]] })).toMatchObject({ weightKg: 90, reps: 6 });
  });

  it('climbs after a set easier than asked, drops after one harder', () => {
    const row = plan({ rirMin: 2, rirMax: 3 });
    const easier = suggest({ row, today: [[90, 6, 4]] });
    const harder = suggest({ row, today: [[90, 6, 'F']] });
    expect(easier.kind === 'load' && easier.weightKg).toBeGreaterThan(90);
    expect(harder.kind === 'load' && harder.weightKg).toBeLessThan(90);
  });

  it('errs light from an open "5+" anchor: it is a lower bound', () => {
    const row = plan({ rirMin: 2, rirMax: 3 });
    const open = suggest({ row, today: [[80, 6, 5]], loads: exact });
    const four = suggest({ row, today: [[80, 6, 4]], loads: exact });
    if (open.kind !== 'load' || four.kind !== 'load') throw new Error('expected loads');
    // 5+ reads exactly like 5, never more: no climb past what was shown.
    expect(open.weightKg).toBeGreaterThan(four.weightKg);
    expect(open.weightKg).toBeLessThanOrEqual((80 * (1 + 11 / 30)) / (1 + 8.5 / 30));
  });

  it("keeps set 1's weight under a same-weight cue (Foundations' 8-6-4)", () => {
    const six = rowPlanOf({ sets: 1, reps: 6, toFailure: true });
    const s = suggest({ row: six, today: [[60, 8, 'F']], sameWeightCue: true });
    expect(s).toEqual({
      kind: 'load',
      weightKg: 60,
      reps: 6,
      basis: 'cue',
      fromSet: 1,
      rough: false,
    });
  });

  it('an extra set past the plan asks what the last planned row asked', () => {
    const last = plan({ rirMin: 1, rirMax: 2 });
    const s = suggest({ row: last, anchorRow: last, today: [[90, 6, 1]] });
    expect(s).toMatchObject({ kind: 'load', weightKg: 90, reps: 6, basis: 'today' });
  });
});

describe('repeat (no effort to solve from)', () => {
  it('unrated history: one step up over the range, down under it, else as last time', () => {
    const row = plan({ reps: 8, repsMax: 10, rirMin: 2, rirMax: 2 });
    const over = suggest({ row, history: history(session(7, [[60, 11]])) });
    const under = suggest({ row, history: history(session(7, [[60, 7]])) });
    const within = suggest({ row, history: history(session(7, [[60, 9]])) });
    expect(over).toMatchObject({ weightKg: 62.5, reps: 8, basis: 'asLastTime' });
    expect(under).toMatchObject({ weightKg: 57.5, reps: 9, basis: 'asLastTime' });
    expect(within).toMatchObject({ weightKg: 60, reps: 9, basis: 'asLastTime' });
  });

  it('an unrated set today is repeated the same way', () => {
    const row = plan({ reps: 8, repsMax: 10, rirMin: 2, rirMax: 2 });
    expect(suggest({ row, today: [[60, 11]] })).toMatchObject({
      weightKg: 62.5,
      reps: 8,
      basis: 'today',
    });
  });

  it('a row naming no effort repeats too', () => {
    expect(
      suggest({ row: plan({ reps: 8 }), history: history(session(7, [[50, 8, 1]])) }),
    ).toMatchObject({ weightKg: 50, reps: 8, basis: 'asLastTime' });
  });
});

describe('body weight works in reps', () => {
  const pullups = plan({ reps: 8, repsMax: 10, rirMin: 2, rirMax: 2 });

  it('set 1 reads the reps to failure at the load and leaves the reserve asked', () => {
    // 10 with 1 left: 11 to failure → 9 with 2 left.
    const s = suggest({
      row: pullups,
      history: history(session(7, [[0, 10, 1]])),
      loadless: true,
    });
    expect(s).toMatchObject({ kind: 'reps', weightKg: 0, reps: 9, basis: 'history' });
  });

  it('set 2 loses about two reps after a set to failure at 10, 120 s', () => {
    // 3 × 8 to failure, set 1 went to 10: (30 + 10) × 0.96 − 30 = 8.4 → 8.
    const s = suggest({
      row: plan({ reps: 8, toFailure: true }),
      today: [[0, 10, 'F']],
      plannedRestSeconds: 120,
      loadless: true,
    });
    expect(s).toMatchObject({ kind: 'reps', weightKg: 0, reps: 8, basis: 'today' });
  });

  it('keeps the reps while a set stays on target, as straight sets keep a weight', () => {
    const s = suggest({ row: pullups, today: [[0, 9, 2]], loadless: true });
    expect(s).toMatchObject({ kind: 'reps', reps: 9, basis: 'today', fromSet: 1 });
  });

  it('holds an added load, and with nothing logged says to do the reps', () => {
    const s = suggest({
      row: pullups,
      history: history(session(7, [[10, 8, 2]])),
      loadless: true,
    });
    expect(s).toMatchObject({ kind: 'reps', weightKg: 10, reps: 8 });
    expect(suggest({ row: pullups, loadless: true })).toEqual({ kind: 'firstTimeReps' });
  });

  it('every set at 0 kg reads as body weight even on other kit', () => {
    const s = suggest({ row: pullups, history: history(session(7, [[0, 10, 1]])) });
    expect(s).toMatchObject({ kind: 'reps', reps: 9 });
  });
});

describe('a %1RM row', () => {
  it('takes that share of the recent estimated max, rounded down', () => {
    // 100 × 5 to failure: max 116.7 → 75 % = 87.5.
    const s = suggest({
      row: plan({ reps: 5, percent1Rm: 75 }),
      history: history(session(7, [[100, 5, 'F']])),
    });
    expect(s).toEqual({
      kind: 'load',
      weightKg: 87.5,
      reps: 5,
      basis: 'max',
      fromSet: null,
      rough: false,
    });
    expect(suggest({ row: plan({ reps: 5, percent1Rm: 75 }) })).toEqual({ kind: 'needsMax' });
  });
});

describe('rounding onto the gym', () => {
  it("shows the extra reps when the gym's next step is too big (a lb rack of 5s)", () => {
    const rack = loadLadder({
      mode: { mode: 'perHand' },
      equipment: 'dumbbell',
      unit: 'lb',
      rack: { start: 5, step: 5 },
      stack: null,
    });
    const lb = (n: number) => lbToKg(n);
    // 4 × 15 to failure after 20 lb × 19: 21.6 lb wanted, the rack holds 20 or 25.
    const s = suggest({
      row: rowPlanOf({ sets: 4, reps: 15, toFailure: true }),
      history: history(session(7, [[lb(20), 19, 'F']])),
      loads: rack,
    });
    expect(s).toMatchObject({ kind: 'load', reps: 18, rough: true });
    expect(s.kind === 'load' && s.weightKg).toBeCloseTo(lb(20), 6);
  });

  it('never shows fewer than one rep when the lightest load is above the target', () => {
    const heavy = loadLadder({
      mode: { mode: 'perSide', baseKg: 20, sides: 2 },
      equipment: 'barbell',
      unit: 'kg',
      rack: DEFAULT_DUMBBELL_RACK.kg,
      stack: null,
    });
    const s = suggest({
      row: plan({ reps: 10, repsMax: 12, toFailure: true }),
      history: history(session(7, [[10, 10, 'F']])),
      loads: heavy,
    });
    expect(s).toMatchObject({ kind: 'load', weightKg: 20 });
    expect(s.kind === 'load' && s.reps).toBeGreaterThanOrEqual(1);
  });
});
