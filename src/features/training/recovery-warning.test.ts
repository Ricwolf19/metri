import { describe, expect, it } from 'vitest';

import type { ExerciseMuscles } from './muscle-load';
import type { Locale, TFunction } from '@/i18n';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';
import { interpolate } from '@/i18n/interpolate';

import {
  muscleVolume,
  recoveryWarning,
  recoveryWarningText,
  sessionShape,
  type MuscleVolume,
  type RecentSession,
} from './recovery-warning';

// The catalog's attribution for the lifts the matrix is built from.
const M: Record<string, ExerciseMuscles> = {
  bench: { primary: ['chest'], secondary: ['triceps', 'front_delts'], category: 'chest' },
  ohp: { primary: ['front_delts'], secondary: ['triceps', 'side_delts'], category: 'shoulders' },
  pushdown: { primary: ['triceps'], secondary: [], category: 'arms' },
  row: { primary: ['mid_back', 'lats'], secondary: ['biceps', 'rear_delts'], category: 'back' },
  pulldown: { primary: ['lats'], secondary: ['biceps'], category: 'back' },
  curl: { primary: ['biceps'], secondary: ['forearms'], category: 'arms' },
  squat: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'lower_back'],
    category: 'legs',
  },
  rdl: { primary: ['hamstrings', 'glutes'], secondary: ['lower_back'], category: 'legs' },
  legPress: { primary: ['quads'], secondary: ['glutes'], category: 'legs' },
  calf: { primary: ['calves'], secondary: [], category: 'legs' },
  crunch: { primary: ['abs'], secondary: [], category: 'core' },
};

const day = (...work: [keyof typeof M, number][]): MuscleVolume =>
  muscleVolume(work.map(([id, sets]) => ({ muscles: M[id], sets })));

const UPPER = day(['bench', 4], ['row', 4], ['ohp', 3], ['pulldown', 3], ['curl', 2]);
const UPPER_B = day(['ohp', 4], ['pulldown', 4], ['bench', 3], ['row', 3], ['pushdown', 2]);
const LOWER = day(['squat', 4], ['rdl', 3], ['legPress', 3], ['calf', 3]);
const LOWER_B = day(['rdl', 4], ['legPress', 4], ['squat', 3], ['calf', 3]);
const PUSH = day(['bench', 4], ['ohp', 3], ['pushdown', 3]);
const PULL = day(['row', 4], ['pulldown', 3], ['curl', 3]);
const FULL = day(['squat', 3], ['bench', 3], ['row', 3], ['rdl', 2], ['ohp', 2]);
const FULL_B = day(['legPress', 3], ['ohp', 3], ['pulldown', 3], ['rdl', 3], ['bench', 2]);
/** Legs with the back and biceps: spread like a full body, built to follow a push day. */
const LEGS_BACK = day(['squat', 4], ['rdl', 3], ['row', 4], ['pulldown', 3], ['curl', 3]);

const yesterday = (volume: MuscleVolume): RecentSession => ({ daysAgo: 1, volume });
const today = (volume: MuscleVolume): RecentSession => ({ daysAgo: 0, volume });

describe('sessionShape', () => {
  it('reads each half of the body from the muscles, never the name', () => {
    expect(sessionShape(UPPER)).toBe('upper');
    expect(sessionShape(PUSH)).toBe('upper');
    expect(sessionShape(LOWER)).toBe('lower');
    expect(sessionShape(FULL)).toBe('full');
  });

  it('an accessory from the other half does not make a split a full body', () => {
    expect(sessionShape(day(['bench', 4], ['row', 4], ['ohp', 3], ['calf', 3]))).toBe('upper');
  });

  it('leaves the trunk out: a core-only day is neither half', () => {
    expect(sessionShape(day(['crunch', 4]))).toBe('none');
  });
});

describe('recoveryWarning', () => {
  it('warns on the same half of the body two days running', () => {
    expect(recoveryWarning(UPPER_B, [yesterday(UPPER)])).toMatchObject({
      kind: 'overlap',
      daysAgo: 1,
    });
    expect(recoveryWarning(LOWER_B, [yesterday(LOWER)])).toMatchObject({
      kind: 'overlap',
      daysAgo: 1,
    });
  });

  it('names the shared muscles, the most planned work first', () => {
    const warning = recoveryWarning(UPPER_B, [yesterday(UPPER)]);
    // Lats: 4 sets of pulldown + 3 of rows; the front delts 4 of presses + half of 3 bench sets.
    expect(warning?.shared.slice(0, 2)).toEqual(['lats', 'front_delts']);
    expect(warning?.shared).not.toContain('quads');
  });

  it('warns on a full body the day after another', () => {
    expect(recoveryWarning(FULL_B, [yesterday(FULL)])).toMatchObject({ kind: 'fullBody' });
  });

  it('warns on a full body after a day that trained part of it', () => {
    expect(recoveryWarning(FULL, [yesterday(UPPER)])).toMatchObject({ kind: 'fullBody' });
    expect(recoveryWarning(FULL, [yesterday(LOWER)])).toMatchObject({ kind: 'fullBody' });
  });

  it('warns on a split the day after a full body that trained it', () => {
    expect(recoveryWarning(PUSH, [yesterday(FULL)])).toMatchObject({ kind: 'overlap' });
  });

  it('stays quiet when the overlap is light', () => {
    // Push after legs, legs after push, pull after push: built to follow each other.
    expect(recoveryWarning(PUSH, [yesterday(LOWER)])).toBeNull();
    expect(recoveryWarning(LOWER, [yesterday(PUSH)])).toBeNull();
    expect(recoveryWarning(PULL, [yesterday(PUSH)])).toBeNull();
    expect(recoveryWarning(UPPER, [yesterday(LOWER)])).toBeNull();
  });

  it('a day spread like a full body that shares nothing with yesterday stays quiet', () => {
    expect(sessionShape(LEGS_BACK)).toBe('full');
    expect(recoveryWarning(LEGS_BACK, [yesterday(PUSH)])).toBeNull();
  });

  it('nothing trained since the last rest day: nothing to say', () => {
    expect(recoveryWarning(UPPER, [])).toBeNull();
    expect(recoveryWarning(FULL, [])).toBeNull();
  });

  it('a muscle that only helped is ready again: three sets of bench leave the triceps fresh', () => {
    const triceps = day(['pushdown', 4]);
    expect(recoveryWarning(triceps, [yesterday(day(['bench', 3]))])).toBeNull();
    // Four sets as a helper are two sets of work: trained.
    expect(recoveryWarning(triceps, [yesterday(day(['bench', 4]))])).toMatchObject({
      kind: 'overlap',
    });
  });

  it('the trunk never overlaps', () => {
    expect(recoveryWarning(day(['crunch', 4]), [yesterday(day(['crunch', 4]))])).toBeNull();
    // A crunch yesterday is no training day for a full body either.
    expect(recoveryWarning(FULL, [yesterday(day(['crunch', 4]))])).toBeNull();
  });

  it('a session earlier today counts, and says so', () => {
    expect(recoveryWarning(UPPER_B, [yesterday(LOWER), today(UPPER)])).toMatchObject({
      kind: 'overlap',
      daysAgo: 0,
    });
  });

  it('adds the recent sessions up: two light days can make a trained muscle', () => {
    const biceps = day(['curl', 4]);
    const oneSet = day(['curl', 1]);
    expect(recoveryWarning(biceps, [yesterday(oneSet)])).toBeNull();
    expect(recoveryWarning(biceps, [yesterday(oneSet), today(oneSet)])).toMatchObject({
      kind: 'overlap',
      daysAgo: 0,
    });
  });
});

const tFor =
  (locale: Locale): TFunction =>
  (key, vars) =>
    interpolate((locale === 'es' ? es : en)[key], vars, 'comma-point');

describe('recoveryWarningText', () => {
  it('says when, and names the three muscles most of the day rests on, mid-sentence', () => {
    const text = recoveryWarningText(
      { kind: 'overlap', daysAgo: 1, shared: ['lats', 'front_delts', 'chest', 'triceps'] },
      tFor('en'),
      'en',
    );
    expect(text).toContain('you trained yesterday: lats, front delts, chest.');
    expect(text).not.toContain('triceps');
  });

  it('a full body says why it wants the rest day, in the lifter’s language', () => {
    const text = recoveryWarningText(
      { kind: 'fullBody', daysAgo: 0, shared: ['quads'] },
      tFor('es'),
      'es',
    );
    expect(text).toContain('cuerpo completo');
    expect(text).toContain('entrenaste hoy: cuádriceps.');
  });
});
