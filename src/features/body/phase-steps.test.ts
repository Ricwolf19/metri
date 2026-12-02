import { describe, expect, it } from 'vitest';

import { paceStepKind, PHASE_STEPS, phaseMoves, stepGuides } from './phase-steps';

const ctx = { phase: 'cut' as const, hasBodyFat: true, hasTdee: true };

describe('the phase steps', () => {
  it('run phase, pace, targets, review', () => {
    expect(PHASE_STEPS).toEqual(['phase', 'pace', 'targets', 'review']);
  });

  it('give a pace to the phases that move the scale and a length to the holds', () => {
    expect(phaseMoves('cut')).toBe(true);
    expect(phaseMoves('bulk')).toBe(true);
    expect(phaseMoves('maintain')).toBe(false);
    expect(phaseMoves('recomp')).toBe(false);
    expect(paceStepKind('cut')).toBe('cut');
    expect(paceStepKind('bulk')).toBe('bulk');
    expect(paceStepKind('maintain')).toBe('hold');
    expect(paceStepKind('recomp')).toBe('hold');
  });
});

describe('stepGuides', () => {
  it('opens on how to choose a phase, and on how to get a body-fat reading when there is none', () => {
    expect(stepGuides('phase', ctx)[0]).toBe('choosing-your-phase');
    expect(stepGuides('phase', { ...ctx, hasBodyFat: false })).toContain('body-fat-guide');
    expect(stepGuides('phase', ctx)).not.toContain('body-fat-guide');
  });

  // A cut's end comes from body fat when there is a reading, else from the healthy BMI band.
  it("answers a cut's pace with where its end comes from, then how fast and why in blocks", () => {
    expect(stepGuides('pace', ctx)).toEqual([
      'body-fat-guide',
      'weight-tracking',
      'adaptive-thermogenesis',
    ]);
    expect(stepGuides('pace', { ...ctx, hasBodyFat: false })[0]).toBe('bmi-healthy-weight');
  });

  it('answers a hold with how to read progress while the scale stays put', () => {
    for (const phase of ['maintain', 'recomp'] as const) {
      expect(stepGuides('pace', { ...ctx, phase })).toEqual([
        'measuring-progress',
        'reading-your-numbers',
      ]);
    }
    expect(stepGuides('pace', { ...ctx, phase: 'bulk' })).toContain('diet-quality');
  });

  it('explains maintenance calories first while they are still missing', () => {
    expect(stepGuides('targets', ctx)).toEqual(['tdee', 'macros', 'personalizing-your-diet']);
    expect(stepGuides('targets', { ...ctx, hasTdee: false })[0]).toBe('bmr-tdee-guide');
  });

  it('ends on weighing in and logging food, and on a stall for a cut', () => {
    expect(stepGuides('review', ctx)).toEqual([
      'weight-tracking',
      'tracking-food',
      'breaking-a-plateau',
    ]);
    expect(stepGuides('review', { ...ctx, phase: 'bulk' })).not.toContain('breaking-a-plateau');
  });

  it('never repeats a guide within a step', () => {
    for (const step of PHASE_STEPS) {
      for (const phase of ['cut', 'maintain', 'recomp', 'bulk'] as const) {
        for (const hasBodyFat of [true, false]) {
          for (const hasTdee of [true, false]) {
            const ids = stepGuides(step, { phase, hasBodyFat, hasTdee });
            expect(new Set(ids).size).toBe(ids.length);
          }
        }
      }
    }
  });
});
