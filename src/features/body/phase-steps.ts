import type { BodyPhase } from '@/db/schema';

/**
 * Starting a phase, one choice at a time (owner's call, 2026-12-02: the one long form did not
 * say what was being chosen): the phase, then how it moves (a cut's goal and pace, a bulk's
 * pace, a hold's length), then the targets that follow, then a review with the check-in day.
 * Presentation only: what is saved and how the targets are worked out are `startGoal` and
 * `phaseTargets`, unchanged.
 */
export const PHASE_STEPS = ['phase', 'pace', 'targets', 'review'] as const;
export type PhaseStep = (typeof PHASE_STEPS)[number];

/** A phase that moves the scale has a pace to pick; a hold has only a length. */
export const phaseMoves = (phase: BodyPhase): boolean => phase === 'cut' || phase === 'bulk';

/** Which version of the second step a phase gets: its label and its question differ. */
export const paceStepKind = (phase: BodyPhase): 'cut' | 'bulk' | 'hold' =>
  phase === 'cut' ? 'cut' : phase === 'bulk' ? 'bulk' : 'hold';

type GuideContext = {
  phase: BodyPhase;
  /** A body-fat reading is saved: without one the phase is not suggested and a cut's end
   * comes from BMI. */
  hasBodyFat: boolean;
  /** Maintenance calories are known: without them there are no targets yet. */
  hasTdee: boolean;
};

/**
 * The guides that answer the doubts a step raises, most useful first, as knowledge-base ids
 * (`app-links.test.ts` holds every one to both languages). Each step reads its own context:
 * the doubt before picking a phase without a body-fat reading is how to get one; the doubt
 * on a cut's pace is where to stop and why it comes in blocks; on a hold, how to tell it is
 * working while the scale does not move.
 */
export const stepGuides = (step: PhaseStep, ctx: GuideContext): string[] => {
  switch (step) {
    case 'phase':
      return [
        'choosing-your-phase',
        ctx.hasBodyFat ? 'personalizing-your-diet' : 'body-fat-guide',
        'body-and-nutrition',
      ];
    case 'pace':
      if (ctx.phase === 'cut') {
        return [
          ctx.hasBodyFat ? 'body-fat-guide' : 'bmi-healthy-weight',
          'weight-tracking',
          'adaptive-thermogenesis',
        ];
      }
      if (ctx.phase === 'bulk') return ['weight-tracking', 'diet-quality', 'progressive-overload'];
      return ['measuring-progress', 'reading-your-numbers'];
    case 'targets':
      return ctx.hasTdee
        ? ['tdee', 'macros', 'personalizing-your-diet']
        : ['bmr-tdee-guide', 'tdee'];
    case 'review':
      return [
        'weight-tracking',
        'tracking-food',
        ctx.phase === 'cut' ? 'breaking-a-plateau' : 'reading-your-numbers',
      ];
  }
};
