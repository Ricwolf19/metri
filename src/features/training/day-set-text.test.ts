import { describe, expect, it } from 'vitest';

import type { TFunction } from '@/i18n';

import type { LoggedSet } from './day-events';
import { daySetText } from './day-set-text';

const set = (over: Partial<LoggedSet>): LoggedSet => ({
  setNumber: 1,
  weightKg: 45.25,
  reps: 20,
  rir: null,
  rpe: null,
  isFailure: false,
  loggedAt: 0,
  ...over,
});

describe('daySetText', () => {
  // The chip's short marks, as the dictionaries spell them (no React Native under vitest).
  const MARKS: Record<string, string> = {
    'set.failureShort': 'F',
    'intensity.rir': 'RIR',
    'intensity.rpe': 'RPE',
  };
  const t = ((key: string) => MARKS[key] ?? key) as unknown as TFunction;

  it('writes the weight as every screen does, never rounded to the half', () => {
    // 45.25 kg read "45.5" here while the summary said 45.25.
    expect(daySetText(set({ isFailure: true }), 'kg', t, 'comma-point')).toBe('45.25×20 F');
  });

  it('carries the effort and the lifter’s number style', () => {
    expect(daySetText(set({ weightKg: 1102.5, rir: 2 }), 'kg', t, 'point-comma')).toBe(
      '1.102,5×20 RIR2',
    );
    expect(daySetText(set({ rpe: 8.5 }), 'kg', t, 'point-comma')).toBe('45,25×20 RPE8,5');
  });
});
