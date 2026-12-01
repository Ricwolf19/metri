import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';

import type { SetLog } from '@/db/schema';
import { settings } from '@/lib/storage';

import type { SuggestionHistory } from './set-suggestion';
import type { RatedSet } from './strength';
import { useSetSuggestion } from './useSetSuggestion';

// The history read is the hook's one trip to the database: each test hands it
// the sessions it needs and counts the reads.
const mockHistory = jest.fn<(...args: unknown[]) => SuggestionHistory>();
jest.mock('./strength.repo', () => ({
  suggestionHistory: (...args: unknown[]) => mockHistory(...args),
}));

type Input = Parameters<typeof useSetSuggestion>[0];

/** The screen's index of what each exercise trains, handed down to the history read. */
const MUSCLES: Input['muscles'] = new Map([
  [
    'cable-row',
    { primary: ['mid_back'], secondary: ['biceps'], category: 'back', equipment: 'cable' },
  ],
]);

const START = new Date(2026, 10, 24, 18);
const DAY = 86_400_000;
const LAST_WEEK = START.getTime() - 7 * DAY;

/** Last week's first set as the history rates it: 100 × 8 with 3 left. */
const lastWeekSet = (over: Partial<RatedSet> = {}): RatedSet => ({
  weightKg: 100,
  reps: 8,
  rir: 3,
  logged: true,
  open: false,
  n: 11,
  load: null,
  ordinal: 0,
  restBeforeSeconds: null,
  at: LAST_WEEK,
  ...over,
});

const history = (set: RatedSet = lastWeekSet()): SuggestionHistory => ({
  sessions: [
    {
      logId: 'last-week',
      startedAt: LAST_WEEK,
      finishedAt: LAST_WEEK + 3_600_000,
      sets: [set],
      prior: 0,
    },
  ],
  lastEver: { at: LAST_WEEK + 3_600_000, set },
});

const logged = (weightKg: number, reps: number, rir: number): SetLog => ({
  id: 'set-1',
  workoutLogId: 'log',
  exerciseId: 'cable-row',
  setNumber: 1,
  weightKg,
  reps,
  rpe: null,
  rir,
  isWarmup: false,
  isFailure: false,
  notes: null,
  restBeforeSeconds: null,
  load: null,
  createdAt: new Date(START.getTime() + 600_000),
  updatedAt: null,
});

// This week asks RIR 2 where last week asked 3: a little heavier, by the plan.
const input = (over: Partial<Input> = {}): Input => ({
  userId: 'u1',
  planned: {
    exerciseId: 'cable-row',
    setGroups: [{ sets: 3, reps: 8, rirMin: 2, rirMax: 2 }],
    restSeconds: 120,
  },
  badges: [],
  sessionStartedAt: START,
  muscles: MUSCLES,
  working: [],
  model: [0, 1, 2].map((i) => ({ i, logged: null })),
  liveIndex: 0,
  priorShared: 0,
  equipment: 'cable',
  inputMode: { mode: 'total' },
  stack: null,
  savedLoad: null,
  unit: 'kg',
  effortMode: 'rir',
  previousWeek: { groups: [{ sets: 3, reps: 8, rirMin: 3, rirMax: 3 }], otherPhase: null },
  enabled: true,
  ...over,
});

/** The same card once set 1 is logged on target: 102.5 × 8 with 2 left. */
const afterSetOne = (): Input => {
  const set = logged(102.5, 8, 2);
  return input({
    working: [set],
    model: [
      { i: 0, logged: set },
      { i: 1, logged: null },
      { i: 2, logged: null },
    ],
    liveIndex: 1,
  });
};

describe('useSetSuggestion', () => {
  beforeEach(() => {
    settings.setDumbbellRack('kg', null);
    mockHistory.mockReset();
    mockHistory.mockReturnValue(history());
  });

  it('reads the history once per card, then follows the sets logged on it', async () => {
    const { result, rerender } = await renderHook((props: Input) => useSetSuggestion(props), {
      initialProps: input(),
    });

    // Set 1 from history: 100 × 8 with 3 left is a 102.5 × 8 with 2 left.
    expect(result.current.live).toMatchObject({
      suggestion: { kind: 'load', weightKg: 102.5, reps: 8, basis: 'history', fromSet: null },
      row: { lo: 8, hi: 8, rirMid: 2 },
      mode: 'rir',
    });
    // The screen's muscle index rides along: the read never builds its own.
    expect(mockHistory).toHaveBeenCalledWith('u1', 'cable-row', START, MUSCLES);

    // Set 1 landed on target: set 2 keeps its weight, from today's set.
    await rerender(afterSetOne());
    expect(result.current.live?.suggestion).toMatchObject({
      kind: 'load',
      weightKg: 102.5,
      reps: 8,
      basis: 'today',
      fromSet: 1,
    });
    // A logged set (or a keystroke) re-renders the card; the history stays read.
    expect(mockHistory).toHaveBeenCalledTimes(1);
  });

  it('words the week objective from history alone, so it holds all session', async () => {
    const { result, rerender } = await renderHook((props: Input) => useSetSuggestion(props), {
      initialProps: input(),
    });
    const expected = { diff: { kind: 'effort' }, otherPhase: null, direction: 'aBitHeavier' };
    expect(result.current.objective).toMatchObject(expected);

    await rerender(afterSetOne());
    expect(result.current.objective).toMatchObject(expected);
  });

  it('keeps the direction to itself when the hint does not move the same way', async () => {
    // Last week's set already left 2: the plan reads heavier, the numbers the same.
    mockHistory.mockReturnValue(history(lastWeekSet({ weightKg: 102.5, rir: 2, n: 10 })));
    const { result } = await renderHook((props: Input) => useSetSuggestion(props), {
      initialProps: input(),
    });
    expect(result.current.objective).toMatchObject({ diff: { kind: 'effort' }, direction: null });
  });

  it('has no hint once every row is settled, and no objective when the plan is unchanged', async () => {
    const { result } = await renderHook((props: Input) => useSetSuggestion(props), {
      initialProps: input({
        liveIndex: null,
        previousWeek: { groups: [{ sets: 3, reps: 8, rirMin: 2, rirMax: 2 }], otherPhase: null },
      }),
    });
    expect(result.current).toEqual({ live: null, objective: null });
  });

  // The built-in programs and a session with no program never turn it on; a custom one does
  // through its switch (`useSuggestionSetting`), off until then.
  it('reads no history, hints nothing and keeps the objective plain while off', async () => {
    const { result, rerender } = await renderHook((props: Input) => useSetSuggestion(props), {
      initialProps: input({ enabled: false }),
    });
    expect(result.current.live).toBeNull();
    // The line still compares the plans, without a direction to follow.
    expect(result.current.objective).toMatchObject({ diff: { kind: 'effort' }, direction: null });
    await rerender({ ...afterSetOne(), enabled: false });
    expect(result.current.live).toBeNull();
    expect(mockHistory).not.toHaveBeenCalled();

    // Switched on mid-session: the next render reads the history and hints.
    await rerender(afterSetOne());
    expect(mockHistory).toHaveBeenCalledTimes(1);
    expect(result.current.live?.suggestion).toMatchObject({ kind: 'load', weightKg: 102.5 });
    expect(result.current.objective).toMatchObject({ direction: 'aBitHeavier' });
  });

  it('reads a machine built the other way as no history at all', async () => {
    // Last week's sets were plates; the machine is a pin stack now.
    mockHistory.mockReturnValue(
      history(lastWeekSet({ load: { kind: 'barbell', barKg: 0, platesKg: [25, 25] } })),
    );
    const stack = { kind: 'machine' as const, baseKg: 5, incrementKg: 5, steps: 0 };
    const { result } = await renderHook((props: Input) => useSetSuggestion(props), {
      initialProps: input({ equipment: 'machine', stack, savedLoad: stack }),
    });
    expect(result.current.live?.suggestion.kind).toBe('firstTime');
  });
});
