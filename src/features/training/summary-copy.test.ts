import { describe, expect, it } from 'vitest';

import type { TFunction } from '@/i18n';

import type { SessionTop } from './session-report';
import {
  loggedSetText,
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
  it('says why the exercise is the top one', () => {
    expect(topExerciseNote(top({ reason: 'progress', gain: 0.05 }), 'kg', t, CP)).toBe(
      'training.topProgress:{"pct":"+5 %"}',
    );
    expect(topExerciseNote(top({ reason: 'record' }), 'kg', t, CP)).toBe('training.topRecord');
    // The volume goes in as a number: `t` writes it in the lifter's style.
    expect(topExerciseNote(top({}), 'lb', t, CP)).toBe(
      'training.topVolume:{"volume":3968.5,"unit":"lb"}',
    );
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
