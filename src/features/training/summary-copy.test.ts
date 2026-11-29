import { describe, expect, it } from 'vitest';

import type { TFunction } from '@/i18n';

import type { SessionTop } from './session-report';
import {
  loggedSetText,
  recordReason,
  sessionRecords,
  setText,
  signedNumber,
  signedPercent,
  topExerciseNote,
} from './summary-copy';

const t = ((key: string, params?: Record<string, unknown>) =>
  params ? `${key}:${JSON.stringify(params)}` : key) as unknown as TFunction;

const CP = 'comma-point';

const top = (over: Partial<SessionTop>): SessionTop => ({
  exerciseId: 'squat',
  name: 'Back Squat',
  reason: 'volume',
  topKg: 120,
  topReps: 5,
  gain: null,
  record: null,
  volumeKg: 1800,
  ...over,
});

describe('signed numbers', () => {
  it('signs a change with the typographic minus, one decimal under ten percent', () => {
    expect(signedPercent(0.0421, CP)).toBe('+4.2 %');
    expect(signedPercent(0.126, CP)).toBe('+13 %');
    expect(signedPercent(-0.05, CP)).toBe('−5 %');
    // A change that rounds away carries no sign.
    expect(signedPercent(0.0004, CP)).toBe('0 %');
    expect(signedPercent(-0.0004, CP)).toBe('0 %');
    expect(signedPercent(0, CP)).toBe('0 %');
    expect(signedNumber(120, CP)).toBe('+120');
    expect(signedNumber(-2.5, CP)).toBe('−2.5');
    expect(signedNumber(0, CP)).toBe('0');
  });

  it("writes the lifter's style: grouped thousands, its decimal", () => {
    expect(signedNumber(1200, CP)).toBe('+1,200');
    expect(signedNumber(-1200.5, 'point-comma')).toBe('−1.200,5');
    expect(signedPercent(0.0421, 'point-comma')).toBe('+4,2 %');
  });
});

describe('topExerciseNote', () => {
  it('says why the exercise is the top one: its 8-week progress, its record, its volume', () => {
    expect(topExerciseNote(top({ reason: 'progress', gain: 0.05 }), 'kg', t, CP)).toBe(
      'training.topProgress:{"pct":"+5 %"}',
    );
    const record = { kind: 'weight' as const, weightKg: 120, reps: 5, e1rmKg: 140 };
    expect(topExerciseNote(top({ reason: 'record', record }), 'kg', t, CP)).toBe('record.weight');
    // The volume goes in as a number: `t` writes it in the lifter's style.
    expect(topExerciseNote(top({}), 'lb', t, CP)).toBe(
      'training.topVolume:{"volume":3968.5,"unit":"lb"}',
    );
  });
});

describe('recordReason', () => {
  it("words each kind of record, in the display unit and the lifter's style", () => {
    expect(
      recordReason({ kind: 'e1rm', weightKg: 97.5, reps: 8, e1rmKg: 123.5 }, 'kg', t, CP),
    ).toBe('record.e1rm:{"value":"123.5","unit":"kg"}');
    expect(
      recordReason(
        { kind: 'e1rm', weightKg: 97.5, reps: 8, e1rmKg: 123.5 },
        'kg',
        t,
        'point-comma',
      ),
    ).toBe('record.e1rm:{"value":"123,5","unit":"kg"}');
    expect(
      recordReason({ kind: 'weight', weightKg: 102.5, reps: 1, e1rmKg: 102.5 }, 'kg', t, CP),
    ).toBe('record.weight');
    expect(recordReason({ kind: 'reps', weightKg: 40, reps: 13, e1rmKg: null }, 'lb', t, CP)).toBe(
      'record.reps:{"weight":"88","unit":"lb"}',
    );
    // A body-weight set's reps are not "at 0 kg".
    expect(recordReason({ kind: 'reps', weightKg: 0, reps: 11, e1rmKg: null }, 'kg', t, CP)).toBe(
      'record.repsBodyweight',
    );
  });
});

// The summary's records and the card's Records style are one list.
describe('sessionRecords', () => {
  it('keeps the exercises that set a record, in logging order, each with it', () => {
    const bench = { kind: 'weight' as const, weightKg: 100, reps: 5, e1rmKg: null };
    const curl = { kind: 'reps' as const, weightKg: 20, reps: 15, e1rmKg: null };
    expect(
      sessionRecords([
        { exerciseId: 'bench', name: 'Bench Press', record: bench },
        { exerciseId: 'squat', name: 'Back Squat', record: null },
        { exerciseId: 'curl', name: 'Curl', record: curl },
      ]),
    ).toEqual([
      { exerciseId: 'bench', name: 'Bench Press', record: bench },
      { exerciseId: 'curl', name: 'Curl', record: curl },
    ]);
    expect(sessionRecords([{ exerciseId: 'squat', name: 'Back Squat', record: null }])).toEqual([]);
  });
});

describe('set lines', () => {
  it('reads a set as the session rows do, effort in the session mode', () => {
    const set = { weightKg: 60, reps: 8, rir: 2, isFailure: false };
    expect(setText(set, 'kg', CP)).toBe('60 kg × 8');
    expect(loggedSetText(set, 'kg', t, 'rir', CP)).toBe('60 kg × 8 @ RIR 2');
    expect(loggedSetText(set, 'kg', t, 'simple', CP)).toBe('60 kg × 8 @ training.effortHard');
    expect(loggedSetText({ ...set, rir: 0, isFailure: true }, 'kg', t, 'rir', CP)).toBe(
      '60 kg × 8 @ training.failure',
    );
    expect(loggedSetText({ ...set, rir: null }, 'kg', t, 'rir', CP)).toBe('60 kg × 8');
  });

  it("writes the weight in the lifter's style", () => {
    expect(setText({ weightKg: 62.5, reps: 8 }, 'kg', 'point-comma')).toBe('62,5 kg × 8');
    expect(setText({ weightKg: 500, reps: 1 }, 'lb', CP)).toBe('1,102.5 lb × 1');
  });

  it('two dumbbells lead with the count, never mistaken for the reps', () => {
    expect(
      loggedSetText(
        {
          weightKg: 30,
          reps: 10,
          rir: null,
          isFailure: false,
          load: { kind: 'dumbbell', perHandKg: 30, hands: 2 },
        },
        'kg',
        t,
        'rir',
        CP,
      ),
    ).toBe('2 × 30 kg × 10');
  });
});
