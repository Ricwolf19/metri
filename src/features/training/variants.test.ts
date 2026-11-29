import { describe, expect, it } from 'vitest';

import { EXERCISE_SEEDS } from './exercises.seed';
import { equipmentVariants, prefillSourceKey, similarExercises, swapOptions } from './variants';

describe('equipmentVariants', () => {
  it('offers the same movement on other kit, never the exercise itself', () => {
    expect(equipmentVariants('overhead-press')).toEqual([
      'seated-barbell-press',
      'seated-dumbbell-press',
      'machine-shoulder-press',
    ]);
    expect(equipmentVariants('my-custom-thing')).toEqual([]);
  });

  // v10: each kit is its own row because the equipment decides how the weight
  // is entered — bar + plates, dumbbells per hand, a machine stack.
  it('offers every kit of the bench press from any of them', () => {
    expect(equipmentVariants('barbell-bench-press')).toEqual([
      'dumbbell-bench-press',
      'smith-machine-bench-press',
      'machine-chest-press',
      'dumbbell-floor-press',
    ]);
    expect(equipmentVariants('smith-machine-bench-press')).toEqual([
      'barbell-bench-press',
      'dumbbell-bench-press',
      'machine-chest-press',
      'dumbbell-floor-press',
    ]);
  });

  // Home: the push-ups progress among themselves (standard, deficit, feet
  // raised), and a chin-up is a pull-up's first swap either way.
  it('keeps the push-ups a family of their own and the chin-up beside the pull-up', () => {
    expect(equipmentVariants('push-up')).toEqual(['deficit-push-up', 'decline-push-up']);
    expect(equipmentVariants('barbell-bench-press')).not.toContain('push-up');
    expect(equipmentVariants('close-grip-push-up')).toEqual(['close-grip-bench-press']);
    expect(equipmentVariants('pull-up')).toContain('chin-up');
    expect(equipmentVariants('chin-up')).toContain('pull-up');
  });

  it('keeps a variant on the equipment its row declares', () => {
    const byId = new Map(EXERCISE_SEEDS.map((e) => [e.id, e]));
    expect(byId.get('dumbbell-bench-press')?.equipment).toBe('dumbbell');
    expect(byId.get('smith-machine-bench-press')?.equipment).toBe('machine');
    expect(byId.get('pull-up')?.equipment).toBe('bodyweight');
    expect(byId.get('walking-lunge')?.unilateral).toBe(true);
  });

  it('only names catalog exercises', () => {
    const ids = new Set(EXERCISE_SEEDS.map((e) => e.id));
    for (const id of ids) for (const v of equipmentVariants(id)) expect(ids).toContain(v);
  });
});

describe('swapOptions', () => {
  it('lists slot alternatives first, then variants, without duplicates', () => {
    expect(
      swapOptions({ exerciseId: 'lying-leg-curl', alternativeExerciseIds: ['leg-extension'] }),
    ).toEqual(['leg-extension', 'standing-leg-curl', 'nordic-hamstring-curl', 'sliding-leg-curl']);
    // Lying and overhead French presses are different movements: separate families.
    expect(equipmentVariants('skullcrusher')).toEqual(['barbell-skullcrusher']);
    expect(equipmentVariants('french-press')).not.toContain('skullcrusher');
  });

  it('offers the planned exercise back after a swap and hides the current one', () => {
    expect(
      swapOptions({
        exerciseId: 'dumbbell-row',
        originalExerciseId: 'machine-row',
        alternativeExerciseIds: [],
      }),
    ).toEqual([
      'machine-row',
      'seated-cable-row',
      't-bar-row',
      'barbell-row',
      'chest-supported-row',
      'band-row',
    ]);
  });

  it('never offers the exercise already on the card', () => {
    const options = swapOptions({
      exerciseId: 'goblet-squat',
      originalExerciseId: 'barbell-back-squat',
      alternativeExerciseIds: ['leg-press'],
    });
    expect(options).not.toContain('goblet-squat');
    expect(options).toEqual([
      'barbell-back-squat',
      'leg-press',
      'smith-machine-squat',
      'hack-squat',
      'kettlebell-goblet-squat',
    ]);
  });
});

describe('prefillSourceKey', () => {
  // The bug: prefill memoised per session kept the swapped-out exercise's loads.
  it('changes when a slot swaps to a variant', () => {
    const before = prefillSourceKey([{ slotId: 's1', exerciseId: 'machine-row' }]);
    const after = prefillSourceKey([{ slotId: 's1', exerciseId: 'dumbbell-row' }]);
    expect(after).not.toBe(before);
  });
});

describe('similarExercises', () => {
  const pool = EXERCISE_SEEDS.map((e) => ({
    ...e,
    secondaryMuscles: e.secondaryMuscles ?? [],
  }));
  const byId = new Map(pool.map((e) => [e.id, e]));

  it('offers other movements for the same muscles, never the family or the excluded', () => {
    const bench = byId.get('barbell-bench-press')!;
    const ids = similarExercises(bench, pool, new Set(['dumbbell-fly'])).map((e) => e.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).not.toContain('barbell-bench-press');
    expect(ids).not.toContain('dumbbell-bench-press');
    expect(ids).not.toContain('dumbbell-fly');
    expect(ids[0]).toBe('cable-fly');
    // Same region, another head: the incline press still trains the chest.
    expect(ids).toContain('incline-bench-press');
  });

  it('never offers a movement for other muscles', () => {
    const curl = byId.get('barbell-curl')!;
    const ids = similarExercises(curl, pool, new Set());
    expect(ids).not.toContain('barbell-bench-press');
    expect(ids).not.toContain('barbell-back-squat');
    // Same body region, another muscle: a triceps movement is no stand-in.
    expect(ids).not.toContain('skullcrusher');
  });

  it('stops at the limit', () => {
    const bench = byId.get('barbell-bench-press')!;
    expect(similarExercises(bench, pool, new Set(), 3)).toHaveLength(3);
  });
});
