import { describe, expect, it } from 'vitest';

import type { Equipment, SetGroup } from '@/db/schema';

import { effortModeFor } from '../effort-mode';
import { EXERCISE_SEEDS } from '../exercises.seed';
import { headShares } from '../muscle-load';
import type { MuscleHead } from '../muscles';
import { badgeLabel } from './badge-copy';
import { isHomePreset, presetDayName, presetProgramCopy, presetRoutineName } from './index';
import { METRI_HOME_3, METRI_HOME_4, METRI_HOME_5 } from './metri-home';
import type { ProgramSeed, SlotSeed, WeekSeed } from './types';

const HOME: ProgramSeed[] = [METRI_HOME_3, METRI_HOME_4, METRI_HOME_5];
const byId = new Map(EXERCISE_SEEDS.map((e) => [e.id, e]));

const slotsOf = (program: ProgramSeed): SlotSeed[] =>
  program.routines.flatMap((r) => r.days.flatMap((d) => d.exercises));

/** Calves and abs rest 1.5 min; every other accessory 2. */
const SHORT_REST = new Set(['single-leg-calf-raise', 'hanging-knee-raise', 'crunch']);

describe.each(HOME.map((p) => [p.id, p] as const))('%s', (id, program) => {
  it('runs 12 weeks as three 4-week phases, each testing reps in its week 4', () => {
    expect(program.durationWeeks).toBe(12);
    expect(program.routines.map((r) => [r.slug, r.durationWeeks ?? 4, r.rmTestWeek])).toEqual([
      ['p1', 4, 4],
      ['p2', 4, 4],
      ['p3', 4, 4],
    ]);
  });

  it('plans only catalog exercises, slots and alternatives alike', () => {
    for (const slot of slotsOf(program)) {
      expect(byId.has(slot.exerciseId), slot.exerciseId).toBe(true);
      for (const alt of slot.alternativeExerciseIds ?? []) expect(byId.has(alt), alt).toBe(true);
    }
  });

  // A home has dumbbells, a bench, a bar and bands; a kettlebell is only a swap.
  it('needs no barbell, machine or cable anywhere', () => {
    const kitOf = (exerciseId: string): Equipment | undefined => byId.get(exerciseId)?.equipment;
    for (const slot of slotsOf(program)) {
      expect(['dumbbell', 'bodyweight', 'band'], slot.exerciseId).toContain(kitOf(slot.exerciseId));
      for (const alt of slot.alternativeExerciseIds ?? [])
        expect(['dumbbell', 'bodyweight', 'band', 'kettlebell'], alt).toContain(kitOf(alt));
    }
  });

  it('prescribes four weeks per slot and rests 3, 2 or 1.5 minutes', () => {
    for (const slot of slotsOf(program)) {
      expect(slot.weeks).toHaveLength(4);
      expect([90, 120, 180]).toContain(slot.restSeconds);
      for (const week of slot.weeks) expect(week.restSeconds).toBe(slot.restSeconds);
    }
  });

  // Reps before load on dumbbells that jump ~10 %.
  it('prescribes a rep range on every slot and week', () => {
    for (const slot of slotsOf(program))
      for (const week of slot.weeks)
        expect(week.repsMax, slot.exerciseId).toBeGreaterThan(week.reps);
  });

  it('stores cues the app resolves in both languages', () => {
    for (const badge of slotsOf(program).flatMap((s) => s.badges ?? [])) {
      expect(badgeLabel(badge, 'es')).toBe(badge);
      expect(badgeLabel(badge, 'en')).not.toBe(badge);
    }
  });

  it('is a home preset', () => {
    expect(isHomePreset(id)).toBe(true);
  });

  it('names itself, every phase and every split in both languages', () => {
    const FALLBACK = '(stored name)';
    expect(presetProgramCopy(id, 'en')).toEqual({
      name: program.name,
      description: program.description,
    });
    for (const locale of ['en', 'es'] as const) {
      const copy = presetProgramCopy(id, locale);
      expect(copy?.name).toMatch(/^Metri (Home|Casa) · \d (days|días)$/);
      for (const routine of program.routines) {
        const routineId = `${id}-${routine.slug}`;
        expect(presetRoutineName(id, routineId, FALLBACK, locale)).not.toBe(FALLBACK);
        for (const day of routine.days)
          expect(
            presetDayName(id, routineId, `${routineId}-${day.slug}`, FALLBACK, locale),
          ).not.toBe(FALLBACK);
      }
    }
  });
});

// Owner's call, 2026-12-01: the 3- and 4-day plans are the beginner versions.
describe.each([METRI_HOME_3, METRI_HOME_4].map((p) => [p.id, p] as const))(
  'the beginner %s',
  (id, program) => {
    // Like Foundations: no RIR to judge anywhere. Every slot fails every week
    // and drops a set of four in week 4, the main lift's first set being the rep test.
    it('takes every working set to failure, with no reps in reserve, like Foundations', () => {
      for (const slot of slotsOf(program)) {
        const [w1] = slot.weeks;
        const { sets, reps, repsMax, restSeconds } = w1;
        const week = (n: number): WeekSeed => ({
          sets: n,
          reps,
          repsMax,
          toFailure: true,
          restSeconds,
        });
        expect(slot.weeks, slot.exerciseId).toEqual([
          week(sets),
          week(sets),
          week(sets),
          week(sets >= 4 ? sets - 1 : sets),
        ]);
        if (SHORT_REST.has(slot.exerciseId)) expect(restSeconds, slot.exerciseId).toBe(90);
      }
    });

    it('rests the main lift, every split’s first exercise, 3 minutes', () => {
      for (const day of program.routines.flatMap((r) => r.days))
        expect(day.exercises[0].restSeconds, day.name).toBe(180);
    });

    it('logs effort in plain words until the lifter picks otherwise', () => {
      expect(effortModeFor(id, null)).toBe('simple');
    });
  },
);

describe('metri-home-5, the intermediate version', () => {
  // The main lift ramps by RIR into a rep test, the secondary compound
  // holds RIR 2, accessories fail every week and drop a set of four in week 4.
  it('writes every slot as a ramp, a steady compound or an accessory, exactly', () => {
    for (const slot of slotsOf(METRI_HOME_5)) {
      const [w1] = slot.weeks;
      const { sets, reps: lo, repsMax: hi } = w1;
      const range = { reps: lo, repsMax: hi };
      if (w1.rirMin === 3) {
        const top: SetGroup = { sets: 1, ...range, toFailure: true };
        const at = (rirMin: number, rirMax: number): WeekSeed => ({
          sets,
          ...range,
          rirMin,
          rirMax,
          restSeconds: 180,
        });
        expect(slot.weeks, slot.exerciseId).toEqual([
          at(3, 4),
          at(2, 3),
          at(1, 2),
          {
            ...top,
            restSeconds: 180,
            setGroups: [top, { sets: sets - 1, ...range, rirMin: 3, rirMax: 4 }],
          },
        ]);
      } else if (w1.rirMin === 2) {
        const held: WeekSeed = { sets, ...range, rirMin: 2, rirMax: 2, restSeconds: 180 };
        expect(slot.weeks, slot.exerciseId).toEqual([
          held,
          held,
          held,
          { sets, ...range, toFailure: true, restSeconds: 180 },
        ]);
      } else {
        const rest = SHORT_REST.has(slot.exerciseId) ? 90 : 120;
        const week = (n: number): WeekSeed => ({
          sets: n,
          ...range,
          toFailure: true,
          restSeconds: rest,
        });
        expect(slot.weeks, slot.exerciseId).toEqual([
          week(sets),
          week(sets),
          week(sets),
          week(sets >= 4 ? sets - 1 : sets),
        ]);
      }
    }
  });

  it('logs effort by RIR until the lifter picks otherwise', () => {
    expect(effortModeFor(METRI_HOME_5.id, null)).toBe('rir');
  });
});

describe('the weekly volume of the home presets', () => {
  /** A set counts once per group, at its best head's share (primary 1, secondary 0.5). */
  const GROUPS: Record<string, MuscleHead[]> = {
    chest: ['chest', 'upper_chest'],
    back: ['lats', 'mid_back'],
    quads: ['quads'],
    hamstrings: ['hamstrings'],
    glutes: ['glutes'],
    biceps: ['biceps'],
    triceps: ['triceps'],
    sideDelts: ['side_delts'],
  };
  const share = (exerciseId: string, group: string): number => {
    const seed = byId.get(exerciseId);
    if (!seed) throw new Error(exerciseId);
    const shares = headShares({
      primary: seed.primaryMuscles,
      secondary: seed.secondaryMuscles,
      category: seed.category,
    });
    return Math.max(0, ...GROUPS[group].map((head) => shares.get(head) ?? 0));
  };

  // Weeks 1–3 of every phase (week 4 only drops an accessory set).
  const cases = HOME.flatMap((program) =>
    program.routines.flatMap((routine) =>
      [0, 1, 2].map(
        (week) => [`${program.id} ${routine.slug} week ${week + 1}`, routine, week] as const,
      ),
    ),
  );

  it.each(cases)('%s reaches every target', (_label, routine, week) => {
    /** Sets a split gives a group that week: fractional, or primary only ("direct"). */
    const daySets = (group: string, direct = false): number[] =>
      routine.days.map((day) =>
        day.exercises.reduce((sum, slot) => {
          const s = share(slot.exerciseId, group);
          return sum + slot.weeks[week].sets * (direct ? (s === 1 ? 1 : 0) : s);
        }, 0),
      );
    const total = (sets: number[]) => sets.reduce((a, b) => a + b, 0);
    for (const group of ['chest', 'back', 'quads', 'hamstrings', 'glutes']) {
      expect(total(daySets(group)), group).toBeGreaterThanOrEqual(10);
      expect(total(daySets(group)), group).toBeLessThanOrEqual(20);
    }
    for (const group of ['biceps', 'triceps'])
      expect(total(daySets(group)), group).toBeGreaterThanOrEqual(10);
    expect(total(daySets('sideDelts', true))).toBeGreaterThanOrEqual(8);
    // Twice a week at least: a split counts when it gives the group 2 sets or more.
    for (const group of Object.keys(GROUPS))
      expect(daySets(group).filter((n) => n >= 2).length, group).toBeGreaterThanOrEqual(2);
  });
});

describe('isHomePreset', () => {
  it('leaves the gym presets and anything custom out', () => {
    expect(isHomePreset('metri-foundations')).toBe(false);
    expect(isHomePreset('metri-progression')).toBe(false);
    expect(isHomePreset('u1-my-program')).toBe(false);
  });
});
