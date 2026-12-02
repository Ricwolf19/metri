import type { SetGroup } from '@/db/schema';
import type { Locale } from '@/i18n';

import type { PresetCopy, ProgramSeed, SlotSeed, WeekSeed } from './types';

/**
 * "Metri Home" — powerbuilding for a home with a pair of adjustable dumbbells,
 * an adjustable bench, a doorway pull-up bar and bands (a kettlebell only among
 * the alternatives): 3, 4 or 5 days a week, 12 weeks as three 4-week phases —
 * paused base (a plain pause at the bottom of the main lifts), longer pauses
 * (2 s), more reps.
 *
 * Every prescription is a rep RANGE (double progression): adjustable dumbbells
 * jump about 10 % at a time, so reps come before load, and the ranges rise by
 * phase because at home the load stops rising. Week 4 of every phase is a REP
 * test: the main lift's top set, every clean rep at the week-3 load.
 *
 * The 3- and 4-day plans are the BEGINNER versions (owner's call, 2026-12-01):
 * like Foundations, every working set goes to failure with no reps in reserve
 * to judge, and they log effort in plain words (`PRESET_EFFORT_MODE`). Their
 * compounds are `compound` slots, their accessories `acc`. The 5-day plan
 * keeps the intermediate's RIR: the main lift RAMPS from 3–4 reps in reserve to
 * 1–2 and its week-4 top set fails while the rest back off; the secondary
 * compound holds RIR 2, then fails in week 4; accessories go to failure every
 * week — light loads only build muscle near failure, and RIR is guessed worst
 * past ~12 reps. Rests: 3 min main lifts and compounds, 2 min accessories,
 * 1.5 min calves and abs. No split repeats an exercise.
 */

/** "3 min" — main lifts, presses and lower-body compounds. */
const REST_MAIN = 180;
/** "2 min" — accessories. */
const REST_ACCESSORY = 120;
/** "1.5 min" — calves and abs. */
const REST_SHORT = 90;

type SlotOptions = {
  badges?: string[];
  alternatives?: string[];
  /** An accessory's rest when it is not the 2-minute default. */
  rest?: number;
};

const slot = (
  exerciseId: string,
  restSeconds: number,
  options: SlotOptions,
  weeks: WeekSeed[],
): SlotSeed => ({
  exerciseId,
  restSeconds,
  weeks,
  ...(options.badges?.length ? { badges: options.badges } : {}),
  ...(options.alternatives?.length ? { alternativeExerciseIds: options.alternatives } : {}),
});

/**
 * The 5-day plan's main lift: `sets × lo–hi` at RIR 3–4, 2–3, 1–2, then week
 * 4's ONE top set to failure — the rep test — and the rest at RIR 3–4.
 * Progression's own week-4 pattern; the flat fields mirror the first group, as
 * its ladder does.
 */
const ramp = (
  exerciseId: string,
  sets: number,
  lo: number,
  hi: number,
  options: SlotOptions = {},
): SlotSeed => {
  const week = (rirMin: number, rirMax: number): WeekSeed => ({
    sets,
    reps: lo,
    repsMax: hi,
    rirMin,
    rirMax,
    restSeconds: REST_MAIN,
  });
  const top: SetGroup = { sets: 1, reps: lo, repsMax: hi, toFailure: true };
  const backOff: SetGroup = { sets: sets - 1, reps: lo, repsMax: hi, rirMin: 3, rirMax: 4 };
  return slot(exerciseId, REST_MAIN, options, [
    week(3, 4),
    week(2, 3),
    week(1, 2),
    { ...top, restSeconds: REST_MAIN, setGroups: [top, backOff] },
  ]);
};

/** The 5-day plan's secondary compound: RIR 2 for three weeks (the sheets' RDL row), to failure in week 4. */
const steady = (
  exerciseId: string,
  sets: number,
  lo: number,
  hi: number,
  options: SlotOptions = {},
): SlotSeed => {
  const held = (): WeekSeed => ({
    sets,
    reps: lo,
    repsMax: hi,
    rirMin: 2,
    rirMax: 2,
    restSeconds: REST_MAIN,
  });
  return slot(exerciseId, REST_MAIN, options, [
    held(),
    held(),
    held(),
    { sets, reps: lo, repsMax: hi, toFailure: true, restSeconds: REST_MAIN },
  ]);
};

/** `sets × lo–hi` to failure every week; week 4 drops a set from a slot of four or more. */
const failing = (
  exerciseId: string,
  sets: number,
  lo: number,
  hi: number,
  rest: number,
  options: SlotOptions,
): SlotSeed => {
  const week = (n: number): WeekSeed => ({
    sets: n,
    reps: lo,
    repsMax: hi,
    toFailure: true,
    restSeconds: rest,
  });
  const last = sets >= 4 ? sets - 1 : sets;
  return slot(exerciseId, rest, options, [week(sets), week(sets), week(sets), week(last)]);
};

/** An accessory: to failure every week, at 2 minutes unless it says otherwise. */
const acc = (
  exerciseId: string,
  sets: number,
  lo: number,
  hi: number,
  options: SlotOptions = {},
): SlotSeed => failing(exerciseId, sets, lo, hi, options.rest ?? REST_ACCESSORY, options);

/**
 * A compound of the beginner versions (3 and 4 days), main lift or secondary:
 * to failure every week like an accessory, at the main lifts' 3 minutes, with
 * no reps in reserve to judge — Foundations' rule. On the main lift, week 4's
 * first set is the rep test: the week-3 load, every clean rep.
 */
const compound = (
  exerciseId: string,
  sets: number,
  lo: number,
  hi: number,
  options: SlotOptions = {},
): SlotSeed => failing(exerciseId, sets, lo, hi, REST_MAIN, options);

/* ── Cues and the swaps a home lifter needs first ────────────────────────── */

// Stored in Spanish like every preset cue; `badgeLabel` resolves them at render.
const PAUSE = ['Pausa'];
const PAUSE_2S = ['Pausa 2s'];
const HEELS = ['Talones elevados'];

/** Short of the range on the bar, or no bar today. */
const PULL_UP_ALTS = ['band-assisted-pull-up', 'negative-pull-up', 'band-lat-pulldown'];
/** No bench for the chest support: the band; the one-arm row the other way round. */
const ROW_ALTS = ['chest-supported-row', 'band-row'];
const SUPPORTED_ROW_ALTS = ['dumbbell-row', 'band-row'];
const FACE_PULL_ALTS = ['band-pull-apart', 'rear-delt-fly'];
const SPLIT_SQUAT_ALTS = ['step-up', 'split-squat'];
const SINGLE_LEG_RDL_ALTS = ['dumbbell-romanian-deadlift', 'kettlebell-swing'];

const PHASES = [
  { slug: 'p1', name: 'Phase 1 — Paused base', orderIndex: 1 },
  { slug: 'p2', name: 'Phase 2 — Longer pauses', orderIndex: 2 },
  { slug: 'p3', name: 'Phase 3 — More reps', orderIndex: 3 },
] as const;

const ROUTINE_NAMES: Record<Locale, Record<string, string>> = {
  es: {
    p1: 'Fase 1 — Base con pausa',
    p2: 'Fase 2 — Pausas largas',
    p3: 'Fase 3 — Más repeticiones',
  },
  en: {
    p1: 'Phase 1 — Paused base',
    p2: 'Phase 2 — Longer pauses',
    p3: 'Phase 3 — More reps',
  },
};

/** Split names repeat across the phases: `${phase}.${split}` for every phase. */
const dayNames = (names: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    PHASES.flatMap(({ slug }) =>
      Object.entries(names).map(([split, name]) => [`${slug}.${split}`, name]),
    ),
  );

type HomeContent = Record<Locale, PresetCopy>;

/**
 * The home plans' shared copy (owner's call, 2026-12-02: a short lead on the
 * card, the rest on demand): the kit, the week-4 rep test of the beginner
 * plans, and what dumbbells cannot build, said plainly.
 */
const HOME_NEEDS: Record<Locale, string> = {
  es: 'Un par de mancuernas ajustables, un banco ajustable, una barra de dominadas para puerta y bandas elásticas. La kettlebell es opcional.',
  en: 'A pair of adjustable dumbbells, an adjustable bench, a doorway pull-up bar and resistance bands. A kettlebell is optional.',
};
const HOME_REP_TEST: Record<Locale, string> = {
  es: 'La semana 4 de cada fase pone a prueba los básicos: una serie con todas las repeticiones limpias que logres con el peso de la semana 3.',
  en: 'Week 4 of each phase tests the main lifts: one set of every clean rep you can at your week-3 weight.',
};
const HOME_PLAINLY: Record<Locale, string> = {
  es: 'Las mancuernas y el peso corporal construyen músculo de verdad si cada serie es dura, pero limitan cuánto peso pueden mover tus piernas y tu espalda, y no construyen una sentadilla, un press banca ni un peso muerto máximos con barra. Cuando tus mancuernas más pesadas se queden cortas, entrena en un gimnasio.',
  en: 'Dumbbells and bodyweight build real muscle when every set is hard, but they cap how heavy your legs and back can train, and they cannot build a maximal barbell squat, bench press or deadlift. When your heaviest dumbbells stop being enough, train in a gym.',
};
const HOME_BEGINNER: Record<Locale, { who: string; failure: string }> = {
  es: {
    who: 'Principiantes que entrenan en casa: no hay repeticiones en reserva que calcular.',
    failure: 'Todas las series efectivas van al fallo.',
  },
  en: {
    who: 'Beginners training at home: there are no reps in reserve to judge.',
    failure: 'Every working set goes to failure.',
  },
};

/* ── Metri Home · 3 days: full body A / B / C ────────────────────────────── */

const FULL_BODY = ['full_body'];

const LEAD_EN_3 = 'Powerbuilding at home for beginners: full body, on dumbbells and hard sets.';

export const METRI_HOME_3: ProgramSeed = {
  id: 'metri-home-3',
  name: 'Metri Home · 3 days',
  description: LEAD_EN_3,
  durationWeeks: 12,
  routines: [
    {
      ...PHASES[0],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Full body A',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('bulgarian-split-squat', 4, 6, 10, {
              badges: PAUSE,
              alternatives: ['split-squat'],
            }),
            compound('dumbbell-bench-press', 4, 6, 10, {
              badges: PAUSE,
              alternatives: ['deficit-push-up'],
            }),
            acc('dumbbell-row', 3, 8, 12, { alternatives: ROW_ALTS }),
            acc('sliding-leg-curl', 3, 8, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('lateral-raise', 4, 12, 20),
            acc('skullcrusher', 3, 10, 15, { alternatives: ['close-grip-push-up'] }),
            acc('single-leg-calf-raise', 3, 10, 15, { rest: REST_SHORT }),
          ],
        },
        {
          slug: 'b',
          name: 'Full body B',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('chin-up', 4, 5, 8, { alternatives: PULL_UP_ALTS }),
            compound('dumbbell-romanian-deadlift', 3, 8, 12, {
              alternatives: ['kettlebell-swing'],
            }),
            compound('seated-dumbbell-press', 3, 8, 12),
            acc('goblet-squat', 3, 12, 20, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('deficit-push-up', 3, 8, 15),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('incline-dumbbell-curl', 3, 10, 15, { alternatives: ['dumbbell-curl'] }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Full body C',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('incline-dumbbell-press', 4, 8, 12, { alternatives: ['decline-push-up'] }),
            compound('front-foot-elevated-split-squat', 3, 8, 12, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('chest-supported-row', 3, 8, 12, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('nordic-hamstring-curl', 3, 4, 8, { alternatives: ['sliding-leg-curl'] }),
            acc('lateral-raise', 4, 12, 20),
            acc('hammer-curl', 3, 10, 15),
            acc('overhead-tricep-extension', 3, 10, 15),
            acc('single-leg-calf-raise', 3, 10, 15, { rest: REST_SHORT }),
          ],
        },
      ],
    },
    {
      ...PHASES[1],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Full body A',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('bulgarian-split-squat', 4, 8, 12, {
              badges: PAUSE_2S,
              alternatives: ['split-squat'],
            }),
            compound('dumbbell-bench-press', 4, 6, 10, {
              badges: PAUSE_2S,
              alternatives: ['deficit-push-up'],
            }),
            acc('dumbbell-row', 3, 10, 15, { alternatives: ROW_ALTS }),
            acc('sliding-leg-curl', 3, 10, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('lateral-raise', 4, 12, 20),
            acc('close-grip-push-up', 3, 8, 15, { alternatives: ['skullcrusher'] }),
            acc('single-leg-calf-raise', 3, 10, 15, { rest: REST_SHORT }),
          ],
        },
        {
          slug: 'b',
          name: 'Full body B',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('pull-up', 4, 5, 8, { alternatives: PULL_UP_ALTS }),
            // The hinge outgrows the dumbbells first: from here it is one leg at a time.
            compound('single-leg-romanian-deadlift', 3, 8, 12, {
              badges: PAUSE,
              alternatives: SINGLE_LEG_RDL_ALTS,
            }),
            compound('seated-dumbbell-press', 3, 8, 12),
            acc('goblet-squat', 3, 12, 20, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('decline-push-up', 3, 8, 15),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('spider-curl', 3, 10, 15, { alternatives: ['dumbbell-curl'] }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Full body C',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('incline-dumbbell-press', 4, 8, 12, { alternatives: ['decline-push-up'] }),
            compound('front-foot-elevated-split-squat', 3, 8, 12, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('chest-supported-row', 3, 10, 15, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('nordic-hamstring-curl', 3, 5, 8, { alternatives: ['sliding-leg-curl'] }),
            acc('lateral-raise', 4, 12, 20),
            acc('hammer-curl', 3, 10, 15),
            acc('overhead-tricep-extension', 3, 10, 15),
            acc('single-leg-calf-raise', 3, 10, 15, { rest: REST_SHORT }),
          ],
        },
      ],
    },
    {
      ...PHASES[2],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Full body A',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('bulgarian-split-squat', 4, 10, 15, { alternatives: ['split-squat'] }),
            compound('dumbbell-bench-press', 4, 8, 12, { alternatives: ['deficit-push-up'] }),
            acc('dumbbell-row', 3, 10, 15, { alternatives: ROW_ALTS }),
            acc('sliding-leg-curl', 3, 10, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('lateral-raise', 4, 15, 25),
            acc('skullcrusher', 3, 12, 20, { alternatives: ['close-grip-push-up'] }),
            acc('single-leg-calf-raise', 3, 12, 20, { rest: REST_SHORT }),
          ],
        },
        {
          slug: 'b',
          name: 'Full body B',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('chin-up', 4, 6, 10, { alternatives: PULL_UP_ALTS }),
            compound('single-leg-romanian-deadlift', 3, 10, 15, {
              alternatives: SINGLE_LEG_RDL_ALTS,
            }),
            compound('seated-dumbbell-press', 3, 10, 15),
            acc('goblet-squat', 3, 15, 25, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('deficit-push-up', 3, 10, 20),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('incline-dumbbell-curl', 3, 12, 20, { alternatives: ['dumbbell-curl'] }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Full body C',
          focusMuscles: FULL_BODY,
          exercises: [
            compound('incline-dumbbell-press', 4, 10, 15, { alternatives: ['decline-push-up'] }),
            compound('front-foot-elevated-split-squat', 3, 10, 15, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('chest-supported-row', 3, 10, 15, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('nordic-hamstring-curl', 3, 5, 10, { alternatives: ['sliding-leg-curl'] }),
            acc('lateral-raise', 4, 15, 25),
            acc('hammer-curl', 3, 12, 20),
            acc('overhead-tricep-extension', 3, 12, 20),
            acc('single-leg-calf-raise', 3, 12, 20, { rest: REST_SHORT }),
          ],
        },
      ],
    },
  ],
};

export const HOME_CONTENT_3: HomeContent = {
  es: {
    name: 'Metri Casa · 3 días',
    description:
      'Powerbuilding en casa para principiantes: full body, con mancuernas y series duras.',
    facts: ['Principiante', '3 días por semana', '12 semanas', 'En casa', 'Unos 80 min por sesión'],
    more: {
      who: HOME_BEGINNER.es.who,
      needs: HOME_NEEDS.es,
      runs: [
        'Tres fases de 4 semanas de full body A, B y C: base con pausa, pausas largas y más repeticiones.',
        HOME_BEGINNER.es.failure,
        HOME_REP_TEST.es,
      ],
      plainly: HOME_PLAINLY.es,
    },
    routines: ROUTINE_NAMES.es,
    days: dayNames({ a: 'Full body A', b: 'Full body B', c: 'Full body C' }),
  },
  en: {
    name: 'Metri Home · 3 days',
    description: LEAD_EN_3,
    facts: ['Beginner', '3 days a week', '12 weeks', 'At home', 'About 80 min a session'],
    more: {
      who: HOME_BEGINNER.en.who,
      needs: HOME_NEEDS.en,
      runs: [
        'Three 4-week phases of full body A, B and C: a paused base, longer pauses, then more reps.',
        HOME_BEGINNER.en.failure,
        HOME_REP_TEST.en,
      ],
      plainly: HOME_PLAINLY.en,
    },
    routines: ROUTINE_NAMES.en,
    days: dayNames({ a: 'Full body A', b: 'Full body B', c: 'Full body C' }),
  },
};

/* ── Metri Home · 4 days: upper / lower, twice ───────────────────────────── */

const UPPER_FOCUS = ['chest', 'back', 'shoulders', 'biceps', 'triceps'];
const LOWER_FOCUS = ['quads', 'hamstrings', 'glutes', 'calves', 'core'];

const LEAD_EN_4 =
  'Powerbuilding at home for beginners: upper and lower body, on dumbbells and hard sets.';

export const METRI_HOME_4: ProgramSeed = {
  id: 'metri-home-4',
  name: 'Metri Home · 4 days',
  description: LEAD_EN_4,
  durationWeeks: 12,
  routines: [
    {
      ...PHASES[0],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Upper A',
          focusMuscles: UPPER_FOCUS,
          exercises: [
            compound('dumbbell-bench-press', 4, 6, 10, {
              badges: PAUSE,
              alternatives: ['deficit-push-up'],
            }),
            compound('chin-up', 4, 5, 8, { alternatives: PULL_UP_ALTS }),
            compound('seated-dumbbell-press', 3, 8, 12),
            acc('dumbbell-row', 3, 8, 12, { alternatives: ROW_ALTS }),
            acc('lateral-raise', 4, 12, 20),
            acc('incline-dumbbell-curl', 3, 10, 15, { alternatives: ['dumbbell-curl'] }),
            acc('overhead-tricep-extension', 3, 10, 15),
          ],
        },
        {
          slug: 'b',
          name: 'Lower A',
          focusMuscles: LOWER_FOCUS,
          exercises: [
            compound('bulgarian-split-squat', 4, 6, 10, {
              badges: PAUSE,
              alternatives: ['split-squat'],
            }),
            compound('dumbbell-romanian-deadlift', 3, 8, 12, {
              alternatives: ['kettlebell-swing'],
            }),
            acc('goblet-squat', 3, 12, 20, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('sliding-leg-curl', 3, 8, 15, { alternatives: ['nordic-hamstring-curl'] }),
            // Delts on leg days even out the sessions; they never compete with the legs.
            acc('band-pull-apart', 3, 15, 25, { alternatives: ['rear-delt-fly'] }),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Upper B',
          focusMuscles: UPPER_FOCUS,
          exercises: [
            compound('incline-dumbbell-press', 4, 8, 12, { alternatives: ['decline-push-up'] }),
            acc('chest-supported-row', 4, 8, 12, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('deficit-push-up', 3, 8, 15),
            acc('pullover', 3, 10, 15, { alternatives: ['band-lat-pulldown'] }),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('hammer-curl', 3, 10, 15),
            acc('skullcrusher', 3, 10, 15, { alternatives: ['close-grip-push-up'] }),
          ],
        },
        {
          slug: 'd',
          name: 'Lower B',
          focusMuscles: LOWER_FOCUS,
          exercises: [
            compound('single-leg-romanian-deadlift', 4, 8, 12, {
              alternatives: SINGLE_LEG_RDL_ALTS,
            }),
            compound('front-foot-elevated-split-squat', 3, 8, 12, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('nordic-hamstring-curl', 3, 4, 8, { alternatives: ['sliding-leg-curl'] }),
            // The only quad isolation with no machine; step-ups for knees that dislike it.
            acc('sissy-squat', 3, 8, 15, { alternatives: ['step-up'] }),
            acc('lateral-raise', 4, 12, 20),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
          ],
        },
      ],
    },
    {
      ...PHASES[1],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Upper A',
          focusMuscles: UPPER_FOCUS,
          exercises: [
            compound('dumbbell-bench-press', 4, 6, 10, {
              badges: PAUSE_2S,
              alternatives: ['deficit-push-up'],
            }),
            compound('pull-up', 4, 5, 8, { alternatives: PULL_UP_ALTS }),
            compound('seated-dumbbell-press', 3, 8, 12),
            acc('dumbbell-row', 3, 10, 15, { alternatives: ROW_ALTS }),
            acc('lateral-raise', 4, 12, 20),
            acc('spider-curl', 3, 10, 15, { alternatives: ['dumbbell-curl'] }),
            acc('overhead-tricep-extension', 3, 10, 15),
          ],
        },
        {
          slug: 'b',
          name: 'Lower A',
          focusMuscles: LOWER_FOCUS,
          exercises: [
            compound('bulgarian-split-squat', 4, 8, 12, {
              badges: PAUSE_2S,
              alternatives: ['split-squat'],
            }),
            compound('dumbbell-romanian-deadlift', 3, 10, 15, {
              alternatives: ['kettlebell-swing'],
            }),
            acc('goblet-squat', 3, 12, 20, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('sliding-leg-curl', 3, 10, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('band-pull-apart', 3, 15, 25, { alternatives: ['rear-delt-fly'] }),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Upper B',
          focusMuscles: UPPER_FOCUS,
          exercises: [
            compound('incline-dumbbell-press', 4, 8, 12, { alternatives: ['decline-push-up'] }),
            acc('chest-supported-row', 4, 10, 15, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('decline-push-up', 3, 8, 15),
            acc('pullover', 3, 10, 15, { alternatives: ['band-lat-pulldown'] }),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('hammer-curl', 3, 10, 15),
            acc('close-grip-push-up', 3, 8, 15, { alternatives: ['skullcrusher'] }),
          ],
        },
        {
          slug: 'd',
          name: 'Lower B',
          focusMuscles: LOWER_FOCUS,
          exercises: [
            compound('single-leg-romanian-deadlift', 4, 8, 12, {
              badges: PAUSE,
              alternatives: SINGLE_LEG_RDL_ALTS,
            }),
            compound('front-foot-elevated-split-squat', 3, 8, 12, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('nordic-hamstring-curl', 3, 5, 8, { alternatives: ['sliding-leg-curl'] }),
            acc('sissy-squat', 3, 10, 15, { alternatives: ['step-up'] }),
            acc('lateral-raise', 4, 12, 20),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
          ],
        },
      ],
    },
    {
      ...PHASES[2],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Upper A',
          focusMuscles: UPPER_FOCUS,
          exercises: [
            compound('dumbbell-bench-press', 4, 8, 12, { alternatives: ['deficit-push-up'] }),
            compound('chin-up', 4, 6, 10, { alternatives: PULL_UP_ALTS }),
            compound('seated-dumbbell-press', 3, 10, 15),
            acc('dumbbell-row', 3, 10, 15, { alternatives: ROW_ALTS }),
            acc('lateral-raise', 4, 15, 25),
            acc('incline-dumbbell-curl', 3, 12, 20, { alternatives: ['dumbbell-curl'] }),
            acc('overhead-tricep-extension', 3, 12, 20),
          ],
        },
        {
          slug: 'b',
          name: 'Lower A',
          focusMuscles: LOWER_FOCUS,
          exercises: [
            compound('bulgarian-split-squat', 4, 10, 15, { alternatives: ['split-squat'] }),
            compound('dumbbell-romanian-deadlift', 3, 10, 15, {
              alternatives: ['kettlebell-swing'],
            }),
            acc('goblet-squat', 3, 15, 25, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('sliding-leg-curl', 3, 10, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('band-pull-apart', 3, 15, 25, { alternatives: ['rear-delt-fly'] }),
            acc('single-leg-calf-raise', 4, 12, 20, { rest: REST_SHORT }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Upper B',
          focusMuscles: UPPER_FOCUS,
          exercises: [
            compound('incline-dumbbell-press', 4, 10, 15, { alternatives: ['decline-push-up'] }),
            acc('chest-supported-row', 4, 10, 15, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('deficit-push-up', 3, 10, 20),
            acc('pullover', 3, 12, 20, { alternatives: ['band-lat-pulldown'] }),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('hammer-curl', 3, 12, 20),
            acc('skullcrusher', 3, 12, 20, { alternatives: ['close-grip-push-up'] }),
          ],
        },
        {
          slug: 'd',
          name: 'Lower B',
          focusMuscles: LOWER_FOCUS,
          exercises: [
            compound('single-leg-romanian-deadlift', 4, 10, 15, {
              alternatives: SINGLE_LEG_RDL_ALTS,
            }),
            compound('front-foot-elevated-split-squat', 3, 10, 15, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('nordic-hamstring-curl', 3, 5, 10, { alternatives: ['sliding-leg-curl'] }),
            acc('sissy-squat', 3, 12, 20, { alternatives: ['step-up'] }),
            acc('lateral-raise', 4, 15, 25),
            acc('single-leg-calf-raise', 4, 12, 20, { rest: REST_SHORT }),
          ],
        },
      ],
    },
  ],
};

const HOME_DAYS_4: Record<Locale, Record<string, string>> = {
  es: { a: 'Torso A', b: 'Pierna A', c: 'Torso B', d: 'Pierna B' },
  en: { a: 'Upper A', b: 'Lower A', c: 'Upper B', d: 'Lower B' },
};

export const HOME_CONTENT_4: HomeContent = {
  es: {
    name: 'Metri Casa · 4 días',
    description:
      'Powerbuilding en casa para principiantes: torso y pierna, con mancuernas y series duras.',
    facts: [
      'Principiante',
      '4 días por semana',
      '12 semanas',
      'En casa',
      'Unos 70–80 min por sesión',
    ],
    more: {
      who: HOME_BEGINNER.es.who,
      needs: HOME_NEEDS.es,
      runs: [
        'Tres fases de 4 semanas: base con pausa, pausas largas y más repeticiones.',
        'Cada semana: torso A, pierna A, torso B y pierna B.',
        HOME_BEGINNER.es.failure,
        HOME_REP_TEST.es,
      ],
      plainly: HOME_PLAINLY.es,
    },
    routines: ROUTINE_NAMES.es,
    days: dayNames(HOME_DAYS_4.es),
  },
  en: {
    name: 'Metri Home · 4 days',
    description: LEAD_EN_4,
    facts: ['Beginner', '4 days a week', '12 weeks', 'At home', 'About 70–80 min a session'],
    more: {
      who: HOME_BEGINNER.en.who,
      needs: HOME_NEEDS.en,
      runs: [
        'Three 4-week phases: a paused base, longer pauses, then more reps.',
        'Each week: upper A, lower A, upper B and lower B.',
        HOME_BEGINNER.en.failure,
        HOME_REP_TEST.en,
      ],
      plainly: HOME_PLAINLY.en,
    },
    routines: ROUTINE_NAMES.en,
    days: dayNames(HOME_DAYS_4.en),
  },
};

/* ── Metri Home · 5 days: lower A, upper, lower B, push, pull ────────────── */

const LOWER_A_FOCUS = ['quads', 'glutes', 'hamstrings', 'calves', 'core'];
const UPPER_MAIN_FOCUS = ['chest', 'back', 'shoulders'];
const LOWER_B_FOCUS = ['hamstrings', 'glutes', 'quads', 'calves', 'core'];
const PUSH_FOCUS = ['chest', 'shoulders', 'triceps'];
const PULL_FOCUS = ['back', 'biceps', 'shoulders'];

const LEAD_EN_5 = 'Powerbuilding at home for lifters who already train, guided by reps in reserve.';

export const METRI_HOME_5: ProgramSeed = {
  id: 'metri-home-5',
  name: 'Metri Home · 5 days',
  description: LEAD_EN_5,
  durationWeeks: 12,
  routines: [
    {
      ...PHASES[0],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Lower A — squat',
          focusMuscles: LOWER_A_FOCUS,
          exercises: [
            ramp('bulgarian-split-squat', 4, 6, 10, {
              badges: PAUSE,
              alternatives: ['split-squat'],
            }),
            steady('dumbbell-romanian-deadlift', 3, 8, 12, { alternatives: ['kettlebell-swing'] }),
            acc('goblet-squat', 3, 12, 20, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('sliding-leg-curl', 3, 8, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'b',
          name: 'Upper — main lifts',
          focusMuscles: UPPER_MAIN_FOCUS,
          exercises: [
            ramp('dumbbell-bench-press', 4, 6, 10, {
              badges: PAUSE,
              alternatives: ['deficit-push-up'],
            }),
            // The main pull ramps here; the pull day trains the other grip at RIR 2.
            ramp('chin-up', 4, 5, 8, { alternatives: PULL_UP_ALTS }),
            steady('seated-dumbbell-press', 3, 8, 12),
            acc('dumbbell-row', 3, 8, 12, { alternatives: ROW_ALTS }),
            acc('lateral-raise', 4, 12, 20),
            acc('band-pull-apart', 3, 15, 25, { alternatives: ['rear-delt-fly'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Lower B — hinge',
          focusMuscles: LOWER_B_FOCUS,
          exercises: [
            ramp('single-leg-romanian-deadlift', 4, 8, 12, { alternatives: SINGLE_LEG_RDL_ALTS }),
            steady('front-foot-elevated-split-squat', 3, 8, 12, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('nordic-hamstring-curl', 3, 4, 8, { alternatives: ['sliding-leg-curl'] }),
            acc('sissy-squat', 3, 8, 15, { alternatives: ['step-up'] }),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
            acc('crunch', 3, 12, 20, { rest: REST_SHORT, alternatives: ['hanging-knee-raise'] }),
          ],
        },
        {
          slug: 'd',
          name: 'Push',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            ramp('incline-dumbbell-press', 4, 8, 12, { alternatives: ['decline-push-up'] }),
            acc('deficit-push-up', 3, 8, 15),
            acc('dumbbell-fly', 3, 10, 15),
            acc('lateral-raise', 4, 12, 20),
            acc('skullcrusher', 3, 10, 15, { alternatives: ['close-grip-push-up'] }),
            acc('overhead-tricep-extension', 3, 10, 15),
          ],
        },
        {
          slug: 'e',
          name: 'Pull',
          focusMuscles: PULL_FOCUS,
          exercises: [
            steady('pull-up', 3, 5, 8, { alternatives: PULL_UP_ALTS }),
            acc('chest-supported-row', 3, 8, 12, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('pullover', 3, 10, 15, { alternatives: ['band-lat-pulldown'] }),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('incline-dumbbell-curl', 3, 10, 15, { alternatives: ['dumbbell-curl'] }),
            acc('hammer-curl', 3, 10, 15),
          ],
        },
      ],
    },
    {
      ...PHASES[1],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Lower A — squat',
          focusMuscles: LOWER_A_FOCUS,
          exercises: [
            ramp('bulgarian-split-squat', 4, 8, 12, {
              badges: PAUSE_2S,
              alternatives: ['split-squat'],
            }),
            steady('dumbbell-romanian-deadlift', 3, 10, 15, {
              alternatives: ['kettlebell-swing'],
            }),
            acc('goblet-squat', 3, 12, 20, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('sliding-leg-curl', 3, 10, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'b',
          name: 'Upper — main lifts',
          focusMuscles: UPPER_MAIN_FOCUS,
          exercises: [
            ramp('dumbbell-bench-press', 4, 6, 10, {
              badges: PAUSE_2S,
              alternatives: ['deficit-push-up'],
            }),
            ramp('pull-up', 4, 5, 8, { alternatives: PULL_UP_ALTS }),
            steady('seated-dumbbell-press', 3, 8, 12),
            acc('dumbbell-row', 3, 10, 15, { alternatives: ROW_ALTS }),
            acc('lateral-raise', 4, 12, 20),
            acc('band-pull-apart', 3, 15, 25, { alternatives: ['rear-delt-fly'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Lower B — hinge',
          focusMuscles: LOWER_B_FOCUS,
          exercises: [
            ramp('single-leg-romanian-deadlift', 4, 8, 12, {
              badges: PAUSE,
              alternatives: SINGLE_LEG_RDL_ALTS,
            }),
            steady('front-foot-elevated-split-squat', 3, 8, 12, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('nordic-hamstring-curl', 3, 5, 8, { alternatives: ['sliding-leg-curl'] }),
            acc('sissy-squat', 3, 10, 15, { alternatives: ['step-up'] }),
            acc('single-leg-calf-raise', 4, 10, 15, { rest: REST_SHORT }),
            acc('crunch', 3, 12, 20, { rest: REST_SHORT, alternatives: ['hanging-knee-raise'] }),
          ],
        },
        {
          slug: 'd',
          name: 'Push',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            ramp('incline-dumbbell-press', 4, 8, 12, { alternatives: ['decline-push-up'] }),
            acc('decline-push-up', 3, 8, 15),
            acc('dumbbell-fly', 3, 10, 15),
            acc('lateral-raise', 4, 12, 20),
            acc('close-grip-push-up', 3, 8, 15, { alternatives: ['skullcrusher'] }),
            acc('overhead-tricep-extension', 3, 10, 15),
          ],
        },
        {
          slug: 'e',
          name: 'Pull',
          focusMuscles: PULL_FOCUS,
          exercises: [
            steady('chin-up', 3, 5, 8, { alternatives: PULL_UP_ALTS }),
            acc('chest-supported-row', 3, 10, 15, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('pullover', 3, 10, 15, { alternatives: ['band-lat-pulldown'] }),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('spider-curl', 3, 10, 15, { alternatives: ['dumbbell-curl'] }),
            acc('hammer-curl', 3, 10, 15),
          ],
        },
      ],
    },
    {
      ...PHASES[2],
      rmTestWeek: 4,
      days: [
        {
          slug: 'a',
          name: 'Lower A — squat',
          focusMuscles: LOWER_A_FOCUS,
          exercises: [
            ramp('bulgarian-split-squat', 4, 10, 15, { alternatives: ['split-squat'] }),
            steady('dumbbell-romanian-deadlift', 3, 10, 15, {
              alternatives: ['kettlebell-swing'],
            }),
            acc('goblet-squat', 3, 15, 25, {
              badges: HEELS,
              alternatives: ['kettlebell-goblet-squat'],
            }),
            acc('sliding-leg-curl', 3, 10, 15, { alternatives: ['nordic-hamstring-curl'] }),
            acc('single-leg-calf-raise', 4, 12, 20, { rest: REST_SHORT }),
            acc('hanging-knee-raise', 3, 10, 15, { rest: REST_SHORT, alternatives: ['crunch'] }),
          ],
        },
        {
          slug: 'b',
          name: 'Upper — main lifts',
          focusMuscles: UPPER_MAIN_FOCUS,
          exercises: [
            ramp('dumbbell-bench-press', 4, 8, 12, { alternatives: ['deficit-push-up'] }),
            ramp('chin-up', 4, 6, 10, { alternatives: PULL_UP_ALTS }),
            steady('seated-dumbbell-press', 3, 10, 15),
            acc('dumbbell-row', 3, 10, 15, { alternatives: ROW_ALTS }),
            acc('lateral-raise', 4, 15, 25),
            acc('band-pull-apart', 3, 15, 25, { alternatives: ['rear-delt-fly'] }),
          ],
        },
        {
          slug: 'c',
          name: 'Lower B — hinge',
          focusMuscles: LOWER_B_FOCUS,
          exercises: [
            ramp('single-leg-romanian-deadlift', 4, 10, 15, {
              alternatives: SINGLE_LEG_RDL_ALTS,
            }),
            steady('front-foot-elevated-split-squat', 3, 10, 15, {
              alternatives: SPLIT_SQUAT_ALTS,
            }),
            acc('nordic-hamstring-curl', 3, 5, 10, { alternatives: ['sliding-leg-curl'] }),
            acc('sissy-squat', 3, 12, 20, { alternatives: ['step-up'] }),
            acc('single-leg-calf-raise', 4, 12, 20, { rest: REST_SHORT }),
            acc('crunch', 3, 15, 25, { rest: REST_SHORT, alternatives: ['hanging-knee-raise'] }),
          ],
        },
        {
          slug: 'd',
          name: 'Push',
          focusMuscles: PUSH_FOCUS,
          exercises: [
            ramp('incline-dumbbell-press', 4, 10, 15, { alternatives: ['decline-push-up'] }),
            acc('deficit-push-up', 3, 10, 20),
            acc('dumbbell-fly', 3, 12, 20),
            acc('lateral-raise', 4, 15, 25),
            acc('skullcrusher', 3, 12, 20, { alternatives: ['close-grip-push-up'] }),
            acc('overhead-tricep-extension', 3, 12, 20),
          ],
        },
        {
          slug: 'e',
          name: 'Pull',
          focusMuscles: PULL_FOCUS,
          exercises: [
            steady('pull-up', 3, 6, 10, { alternatives: PULL_UP_ALTS }),
            acc('chest-supported-row', 3, 10, 15, { alternatives: SUPPORTED_ROW_ALTS }),
            acc('pullover', 3, 12, 20, { alternatives: ['band-lat-pulldown'] }),
            acc('band-face-pull', 4, 15, 25, { alternatives: FACE_PULL_ALTS }),
            acc('incline-dumbbell-curl', 3, 12, 20, { alternatives: ['dumbbell-curl'] }),
            acc('hammer-curl', 3, 12, 20),
          ],
        },
      ],
    },
  ],
};

const HOME_DAYS_5: Record<Locale, Record<string, string>> = {
  es: {
    a: 'Pierna A — sentadilla',
    b: 'Torso — básicos',
    c: 'Pierna B — bisagra',
    d: 'Empuje',
    e: 'Jalón',
  },
  en: {
    a: 'Lower A — squat',
    b: 'Upper — main lifts',
    c: 'Lower B — hinge',
    d: 'Push',
    e: 'Pull',
  },
};

export const HOME_CONTENT_5: HomeContent = {
  es: {
    name: 'Metri Casa · 5 días',
    description: 'Powerbuilding en casa para quien ya entrena, guiado por repeticiones en reserva.',
    facts: [
      'Intermedio',
      '5 días por semana',
      '12 semanas',
      'En casa',
      'Unos 60–70 min por sesión',
    ],
    more: {
      who: 'Quien ya entrena y sabe calcular sus repeticiones en reserva.',
      needs: HOME_NEEDS.es,
      runs: [
        'Tres fases de 4 semanas: base con pausa, pausas largas y más repeticiones.',
        'Cada semana: dos días de pierna, un día de torso para los básicos, un día de empuje y uno de jalón.',
        'Los básicos pasan de dejar 3–4 repeticiones en reserva a 1–2; los accesorios van al fallo.',
        'La semana 4 de cada fase pone a prueba los básicos con una serie al fallo.',
      ],
      plainly: HOME_PLAINLY.es,
    },
    routines: ROUTINE_NAMES.es,
    days: dayNames(HOME_DAYS_5.es),
  },
  en: {
    name: 'Metri Home · 5 days',
    description: LEAD_EN_5,
    facts: ['Intermediate', '5 days a week', '12 weeks', 'At home', 'About 60–70 min a session'],
    more: {
      who: 'Lifters who already train and can judge reps in reserve.',
      needs: HOME_NEEDS.en,
      runs: [
        'Three 4-week phases: a paused base, longer pauses, then more reps.',
        'Each week: two lower-body days, an upper day for the main lifts, a push day and a pull day.',
        'The main lifts tighten from 3–4 reps in reserve to 1–2; accessories go to failure.',
        'Week 4 of each phase tests the main lifts with one set to failure.',
      ],
      plainly: HOME_PLAINLY.en,
    },
    routines: ROUTINE_NAMES.en,
    days: dayNames(HOME_DAYS_5.en),
  },
};
