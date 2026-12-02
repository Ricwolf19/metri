import type { SetGroup } from '@/db/schema';
import type { Locale } from '@/i18n';

import type { PresetCopy, ProgramSeed, WeekSeed } from './types';

/**
 * "Metri Progression" — 3 phases x 4 weeks, 4 days/week (sides A-D).
 * Every slot carries its explicit four-week prescription (phase 1/2/3,
 * sides A-D). A cell without an RIR token is taken to failure: the sheets'
 * FAQ says the previous program went to failure on everything and this one
 * starts measuring SOME exercises with RIR. A pause without a printed length
 * is a plain "Pausa"; only phase 2's bench prints one (2 s).
 */

/** "3 min" rest — big lifts and presses. */
const REST_MAIN = 180;
/** "2 min" rest — accessories. */
const REST_ACCESSORY = 120;

/** `SxR RIR a-b · rest` cell (single RIR value → a === b). */
const rir = (
  sets: number,
  reps: number,
  rirMin: number,
  rirMax: number,
  restSeconds: number,
): WeekSeed => ({ sets, reps, rirMin, rirMax, restSeconds });

/** `SxR FALLO · rest` cell — also bare `SxR` cells (no effort token → failure). */
const fail = (sets: number, reps: number, restSeconds: number): WeekSeed => ({
  sets,
  reps,
  toFailure: true,
  restSeconds,
});

const groupRir = (sets: number, reps: number, rirMin: number, rirMax: number): SetGroup => ({
  sets,
  reps,
  rirMin,
  rirMax,
});

const groupFail = (sets: number, reps: number): SetGroup => ({ sets, reps, toFailure: true });

/** Week-4 "top set + back-offs" cell; flat fields mirror the first group. */
const ladder = (top: SetGroup, backOff: SetGroup, restSeconds: number): WeekSeed => ({
  ...top,
  restSeconds,
  setGroups: [top, backOff],
});

const PUSH_FOCUS = ['chest', 'shoulders', 'triceps'];
const LEGS_PULL_FOCUS = ['quads', 'hamstrings', 'glutes', 'back', 'biceps'];

/** The lead (owner's call, 2026-12-02: short; the rest is in `more`), the seed's EN base too. */
const LEAD_EN =
  'Powerbuilding for lifters who already train: each 4-week phase builds to a top set to failure.';

export const METRI_PROGRESSION: ProgramSeed = {
  id: 'metri-progression',
  name: 'Metri Progression',
  description: LEAD_EN,
  durationWeeks: 12,
  routines: [
    // ── Phase 1 (month 1) — paused bench and paused squat ──────────────────
    {
      slug: 'p1',
      name: 'Phase 1',
      orderIndex: 1,
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Side A — Chest, shoulders, triceps',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            {
              exerciseId: 'barbell-bench-press',
              badges: ['Pausa'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(4, 6, 3, 4, REST_MAIN),
                rir(4, 6, 2, 3, REST_MAIN),
                rir(4, 6, 1, 2, REST_MAIN),
                ladder(groupRir(1, 6, 0, 0), groupRir(3, 6, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'incline-dumbbell-press',
              restSeconds: REST_MAIN,
              weeks: [
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'machine-fly',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'lateral-raise',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-overhead-extension',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'skullcrusher',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'b',
          name: 'Side B — Legs, back, biceps',
          focusMuscles: LEGS_PULL_FOCUS,
          exercises: [
            {
              exerciseId: 'barbell-back-squat',
              badges: ['Pausa'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(4, 4, 3, 4, REST_MAIN),
                rir(4, 4, 2, 3, REST_MAIN),
                rir(4, 4, 1, 2, REST_MAIN),
                ladder(groupRir(1, 4, 0, 0), groupRir(3, 4, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'romanian-deadlift',
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'leg-extension',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'lat-pulldown',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-pullover',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'hammer-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'barbell-spider-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'c',
          name: 'Side C — Chest, shoulders, triceps',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            {
              exerciseId: 'incline-bench-press',
              restSeconds: REST_MAIN,
              weeks: [
                rir(4, 8, 3, 4, REST_MAIN),
                rir(4, 8, 2, 3, REST_MAIN),
                rir(4, 8, 1, 2, REST_MAIN),
                ladder(groupFail(1, 8), groupRir(2, 8, 3, 3), REST_MAIN),
              ],
            },
            {
              exerciseId: 'seated-barbell-press',
              badges: ['Pausa'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 3, 4, REST_MAIN),
                rir(3, 8, 2, 3, REST_MAIN),
                rir(3, 8, 1, 2, REST_MAIN),
                ladder(groupFail(1, 8), groupRir(2, 8, 3, 3), REST_MAIN),
              ],
            },
            {
              exerciseId: 'seated-dumbbell-press',
              restSeconds: REST_MAIN,
              weeks: [
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'machine-rear-delt-fly',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-kickback',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'd',
          name: 'Side D — Legs, back, biceps',
          focusMuscles: LEGS_PULL_FOCUS,
          exercises: [
            {
              exerciseId: 'deadlift',
              alternativeExerciseIds: ['sumo-deadlift'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(4, 4, 3, 4, REST_MAIN),
                rir(4, 4, 2, 3, REST_MAIN),
                rir(4, 4, 1, 2, REST_MAIN),
                ladder(groupRir(1, 4, 0, 0), groupRir(3, 4, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'hack-squat',
              alternativeExerciseIds: ['bulgarian-split-squat'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'machine-row',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'dumbbell-row',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'barbell-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'incline-dumbbell-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
          ],
        },
      ],
    },
    // ── Phase 2 (month 2) — bench pause goes to 2 s, cable accessories ─────
    {
      slug: 'p2',
      name: 'Phase 2',
      orderIndex: 2,
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Side A — Chest, shoulders, triceps',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            {
              exerciseId: 'barbell-bench-press',
              badges: ['Pausa 2s'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(4, 4, 3, 4, REST_MAIN),
                rir(4, 4, 2, 3, REST_MAIN),
                rir(4, 4, 1, 2, REST_MAIN),
                ladder(groupRir(1, 4, 0, 0), groupRir(3, 4, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'incline-dumbbell-press',
              restSeconds: REST_MAIN,
              weeks: [
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'cable-fly',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-lateral-raise',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-overhead-extension',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'skullcrusher',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'b',
          name: 'Side B — Legs, back, biceps',
          focusMuscles: LEGS_PULL_FOCUS,
          exercises: [
            {
              exerciseId: 'barbell-back-squat',
              badges: ['Pausa'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 6, 3, 4, REST_MAIN),
                rir(3, 6, 2, 3, REST_MAIN),
                rir(3, 6, 1, 2, REST_MAIN),
                ladder(groupRir(1, 6, 0, 0), groupRir(2, 6, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'romanian-deadlift',
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'leg-extension',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'supinated-lat-pulldown',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-pullover',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'hammer-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'barbell-spider-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'c',
          name: 'Side C — Chest, shoulders, triceps',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            {
              exerciseId: 'incline-bench-press',
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 6, 3, 4, REST_MAIN),
                rir(3, 6, 2, 3, REST_MAIN),
                rir(3, 6, 1, 2, REST_MAIN),
                ladder(groupFail(1, 6), groupRir(2, 6, 3, 3), REST_MAIN),
              ],
            },
            {
              exerciseId: 'seated-barbell-press',
              badges: ['Pausa'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 6, 3, 4, REST_MAIN),
                rir(3, 6, 2, 3, REST_MAIN),
                rir(3, 6, 1, 2, REST_MAIN),
                // Printed "1X6 FALLO 2X8 RIR3": kept as printed (the same day's
                // incline reads 2X6), like phase 3's literal D1.
                ladder(groupFail(1, 6), groupRir(2, 8, 3, 3), REST_MAIN),
              ],
            },
            {
              exerciseId: 'seated-dumbbell-press',
              restSeconds: REST_MAIN,
              weeks: [
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'machine-rear-delt-fly',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-kickback',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'd',
          name: 'Side D — Legs, back, biceps',
          focusMuscles: LEGS_PULL_FOCUS,
          exercises: [
            {
              exerciseId: 'deadlift',
              alternativeExerciseIds: ['sumo-deadlift'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 6, 3, 4, REST_MAIN),
                rir(3, 6, 2, 3, REST_MAIN),
                rir(3, 6, 1, 2, REST_MAIN),
                ladder(groupRir(1, 6, 0, 0), groupRir(2, 6, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'hack-squat',
              alternativeExerciseIds: ['bulgarian-split-squat'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'machine-row',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'dumbbell-row',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'barbell-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'incline-dumbbell-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
          ],
        },
      ],
    },
    // ── Phase 3 (month 3) — no pauses, higher reps ─────────────────────────
    {
      slug: 'p3',
      name: 'Phase 3',
      orderIndex: 3,
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Side A — Chest, shoulders, triceps',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            {
              exerciseId: 'barbell-bench-press',
              restSeconds: REST_MAIN,
              weeks: [
                rir(4, 8, 3, 4, REST_MAIN),
                rir(4, 8, 2, 3, REST_MAIN),
                rir(4, 8, 1, 2, REST_MAIN),
                ladder(groupRir(1, 8, 0, 0), groupRir(3, 8, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'incline-dumbbell-press',
              restSeconds: REST_MAIN,
              weeks: [
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(4, 8, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 'cable-fly',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-lateral-raise',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'overhead-tricep-extension',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'barbell-skullcrusher',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'b',
          name: 'Side B — Legs, back, biceps',
          focusMuscles: LEGS_PULL_FOCUS,
          exercises: [
            {
              exerciseId: 'barbell-back-squat',
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 3, 4, REST_MAIN),
                rir(3, 8, 2, 3, REST_MAIN),
                rir(3, 8, 1, 2, REST_MAIN),
                ladder(groupRir(1, 8, 0, 0), groupRir(2, 8, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'romanian-deadlift',
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 12, 2, 2, REST_MAIN),
                rir(3, 12, 2, 2, REST_MAIN),
                rir(3, 12, 2, 2, REST_MAIN),
                fail(3, 12, REST_MAIN),
              ],
            },
            {
              exerciseId: 'leg-extension',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'supinated-lat-pulldown',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-pullover',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'cable-hammer-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'preacher-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
                fail(3, 12, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'c',
          name: 'Side C — Chest, shoulders, triceps',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            {
              exerciseId: 'incline-bench-press',
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 3, 4, REST_MAIN),
                rir(3, 8, 2, 3, REST_MAIN),
                rir(3, 8, 1, 2, REST_MAIN),
                ladder(groupFail(1, 8), groupRir(2, 8, 3, 3), REST_MAIN),
              ],
            },
            {
              exerciseId: 'seated-barbell-press',
              badges: ['Pausa'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 3, 4, REST_MAIN),
                rir(3, 8, 2, 3, REST_MAIN),
                rir(3, 8, 1, 2, REST_MAIN),
                ladder(groupFail(1, 8), groupRir(2, 8, 3, 3), REST_MAIN),
              ],
            },
            {
              exerciseId: 'machine-shoulder-press',
              restSeconds: REST_MAIN,
              weeks: [
                fail(4, 12, REST_MAIN),
                fail(4, 12, REST_MAIN),
                fail(4, 12, REST_MAIN),
                fail(3, 12, REST_MAIN),
              ],
            },
            {
              exerciseId: 'rear-delt-fly',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
                fail(5, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'tricep-pushdown',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
          ],
        },
        {
          slug: 'd',
          name: 'Side D — Legs, back, biceps',
          focusMuscles: LEGS_PULL_FOCUS,
          exercises: [
            {
              exerciseId: 'deadlift',
              alternativeExerciseIds: ['sumo-deadlift'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 3, 4, REST_MAIN),
                rir(3, 8, 2, 3, REST_MAIN),
                rir(3, 8, 1, 2, REST_MAIN),
                // PB2 phase 3, side D: 1x8 RIR 0 + 2x6 RIR 3-4 (the back-offs drop reps).
                ladder(groupRir(1, 8, 0, 0), groupRir(2, 6, 3, 4), REST_MAIN),
              ],
            },
            {
              exerciseId: 'hack-squat',
              alternativeExerciseIds: ['bulgarian-split-squat'],
              restSeconds: REST_MAIN,
              weeks: [
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                rir(3, 8, 2, 2, REST_MAIN),
                fail(3, 8, REST_MAIN),
              ],
            },
            {
              exerciseId: 't-bar-row',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
                fail(4, 10, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'seated-cable-row',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
                fail(4, 12, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'barbell-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
                fail(3, 8, REST_ACCESSORY),
              ],
            },
            {
              exerciseId: 'incline-dumbbell-curl',
              restSeconds: REST_ACCESSORY,
              weeks: [
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(4, 15, REST_ACCESSORY),
                fail(3, 15, REST_ACCESSORY),
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** Localized program, routine, and day names. Day keys: `${routineSlug}.${daySlug}`. */
export const PROGRESSION_CONTENT: Record<Locale, PresetCopy> = {
  es: {
    name: 'Metri Progresión',
    description:
      'Powerbuilding para quien ya entrena: cada fase de 4 semanas culmina en una serie tope al fallo.',
    facts: ['Intermedio', '4 días por semana', '12 semanas', 'Gimnasio'],
    more: {
      who: 'Quien ya entrena y sabe calcular sus repeticiones en reserva: el paso siguiente a Metri Cimientos.',
      needs: 'Un gimnasio: barra, rack, banco, mancuernas, máquinas y poleas.',
      runs: [
        'Tres fases de 4 semanas, caras A a D: dos días de pecho, hombro y tríceps, y dos de pierna, espalda y bíceps.',
        'El esfuerzo se mide en repeticiones en reserva (RIR) y se recorta semana a semana.',
        'La semana 4 culmina con una serie tope al fallo seguida de series de descarga.',
        'Descansa 3 minutos en básicos y presses, 2 en accesorios.',
      ],
    },
    routines: {
      p1: 'Fase 1',
      p2: 'Fase 2',
      p3: 'Fase 3',
    },
    days: {
      'p1.a': 'Cara A — Pecho, hombro, tríceps',
      'p1.b': 'Cara B — Pierna, espalda, bíceps',
      'p1.c': 'Cara C — Pecho, hombro, tríceps',
      'p1.d': 'Cara D — Pierna, espalda, bíceps',
      'p2.a': 'Cara A — Pecho, hombro, tríceps',
      'p2.b': 'Cara B — Pierna, espalda, bíceps',
      'p2.c': 'Cara C — Pecho, hombro, tríceps',
      'p2.d': 'Cara D — Pierna, espalda, bíceps',
      'p3.a': 'Cara A — Pecho, hombro, tríceps',
      'p3.b': 'Cara B — Pierna, espalda, bíceps',
      'p3.c': 'Cara C — Pecho, hombro, tríceps',
      'p3.d': 'Cara D — Pierna, espalda, bíceps',
    },
  },
  en: {
    name: 'Metri Progression',
    description: LEAD_EN,
    facts: ['Intermediate', '4 days a week', '12 weeks', 'Gym'],
    more: {
      who: 'Lifters who already train and can judge reps in reserve: the step after Metri Foundations.',
      needs: 'A gym: a barbell, a rack, a bench, dumbbells, machines and cables.',
      runs: [
        'Three 4-week phases, sides A to D: two chest, shoulder and triceps days, two leg, back and biceps days.',
        'Effort is set in reps in reserve (RIR) and tightens week by week.',
        'Week 4 peaks with a top set to failure, followed by back-off sets.',
        'Rest 3 minutes on the big lifts and presses, 2 on accessories.',
      ],
    },
    routines: {
      p1: 'Phase 1',
      p2: 'Phase 2',
      p3: 'Phase 3',
    },
    days: {
      'p1.a': 'Side A — Chest, shoulders, triceps',
      'p1.b': 'Side B — Legs, back, biceps',
      'p1.c': 'Side C — Chest, shoulders, triceps',
      'p1.d': 'Side D — Legs, back, biceps',
      'p2.a': 'Side A — Chest, shoulders, triceps',
      'p2.b': 'Side B — Legs, back, biceps',
      'p2.c': 'Side C — Chest, shoulders, triceps',
      'p2.d': 'Side D — Legs, back, biceps',
      'p3.a': 'Side A — Chest, shoulders, triceps',
      'p3.b': 'Side B — Legs, back, biceps',
      'p3.c': 'Side C — Chest, shoulders, triceps',
      'p3.d': 'Side D — Legs, back, biceps',
    },
  },
};
