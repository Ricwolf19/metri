import type { Locale } from '@/i18n';

import { EXPORT_VERSION } from './export-data';

/** LLM prompt that interviews the lifter and writes a training file the Train tab imports. Kept
 * out of the i18n dictionaries: a multi-KB document, not a UI string, and the en/es parity gate
 * should not carry it. */

/**
 * The example the prompt ends on: a real, importable document (a test imports it), so the
 * assistant copies field names that exist — the old skeleton's `weeks` and `restSeconds` were no
 * columns, and its sessions lacked the `weekNumber` the table requires. Sessions hang on a
 * FINISHED run of the program: an enrollment the app did not start has no copy of the plan to
 * run, so the lifter starts the program in the app.
 */
export const TRAINING_EXAMPLE = {
  app: 'metri',
  exportVersion: EXPORT_VERSION,
  exportedAt: 1767312000000,
  data: {
    exercises: [{ id: 'ex-1', name: 'Back squat', category: 'legs', equipment: 'barbell' }],
    programs: [{ id: 'prog-1', name: 'Strength block', description: 'Three days a week' }],
    routines: [
      { id: 'phase-1', programId: 'prog-1', name: 'Base', orderIndex: 0, durationWeeks: 4 },
    ],
    workoutDays: [{ id: 'split-1', routineId: 'phase-1', name: 'Legs', orderIndex: 0 }],
    workoutDayExercises: [
      {
        id: 'slot-1',
        workoutDayId: 'split-1',
        exerciseId: 'ex-1',
        orderIndex: 0,
        defaultRestSeconds: 180,
      },
    ],
    weekConfigs: [
      {
        id: 'week-1',
        workoutDayExerciseId: 'slot-1',
        weekNumber: 1,
        sets: 3,
        reps: 5,
        repsMax: 8,
        rirMin: 1,
        rirMax: 2,
      },
    ],
    userPrograms: [{ id: 'run-1', programId: 'prog-1', status: 'completed', currentWeek: 1 }],
    workoutLogs: [
      {
        id: 'session-1',
        userProgramId: 'run-1',
        workoutDayId: 'split-1',
        weekNumber: 1,
        status: 'completed',
        startedAt: '2026-01-05T18:00:00.000Z',
        completedAt: '2026-01-05T19:00:00.000Z',
        durationSeconds: 3600,
      },
    ],
    setLogs: [
      {
        id: 'set-1',
        workoutLogId: 'session-1',
        exerciseId: 'ex-1',
        setNumber: 1,
        weightKg: 100,
        reps: 5,
        rir: 2,
      },
    ],
    trainingDays: [{ id: 'day-1', date: '2026-01-05', status: 'trained' }],
  },
};

const RULES_EN = `Rules:
- Output ONLY the JSON document, no prose, no markdown fences. If you can create files, give me one named metri-training.json.
- Keep "app", "exportVersion" (${EXPORT_VERSION}) and every key of the example exactly as written; "exportedAt" is epoch milliseconds.
- Ids are any unique strings; keep every reference consistent (a set's "exerciseId" matches an exercise "id", a session's "workoutDayId" a split's "id"). The app replaces every id on import.
- A program is phases ("routines", "durationWeeks" each) holding splits ("workoutDays") holding exercises ("workoutDayExercises", rest in seconds), with one "weekConfigs" row per exercise and week of its phase: "sets", "reps", optionally "repsMax", "rirMin", "rirMax".
- Sessions ("workoutLogs") belong to a finished run of the program ("userPrograms", "status": "completed"); I start programs in the app myself. Each session has its "weekNumber" (the week within its phase) and ISO-8601 "startedAt"/"completedAt"; each set ("setLogs") its "setNumber", "weightKg" and "reps", optionally "rir" (reps left in reserve, 0-5).
- "trainingDays" marks calendar days: "date" as local YYYY-MM-DD, "status" one of trained, rest, skipped, active.
- "category" is one of chest, back, legs, shoulders, arms, core, full_body, cardio; "equipment" one of barbell, dumbbell, machine, cable, bodyweight, kettlebell, band, other.
- Weights in kg. Arrays may be empty; leave out what I don't have. Never invent history I did not describe.`;

const RULES_ES = `Reglas:
- Devuelve SOLO el documento JSON, sin prosa ni bloques markdown. Si puedes crear archivos, dame uno llamado metri-training.json.
- Conserva "app", "exportVersion" (${EXPORT_VERSION}) y todas las claves del ejemplo tal cual; "exportedAt" es epoch en milisegundos. Los nombres de ejercicios, programas y splits van en español.
- Los ids son cadenas únicas cualesquiera; mantén cada referencia consistente (el "exerciseId" de una serie coincide con el "id" de un ejercicio, el "workoutDayId" de una sesión con el "id" de un split). La app reemplaza todos los ids al importar.
- Un programa son fases ("routines", con "durationWeeks" cada una) que contienen splits ("workoutDays") que contienen ejercicios ("workoutDayExercises", descanso en segundos), con una fila de "weekConfigs" por ejercicio y semana de su fase: "sets", "reps" y, si aplica, "repsMax", "rirMin", "rirMax".
- Las sesiones ("workoutLogs") pertenecen a una pasada terminada del programa ("userPrograms" con "status": "completed"); los programas los empiezo yo en la app. Cada sesión lleva su "weekNumber" (la semana dentro de su fase) y "startedAt"/"completedAt" en ISO-8601; cada serie ("setLogs") su "setNumber", "weightKg" y "reps" y, si aplica, "rir" (repeticiones en reserva, 0-5).
- "trainingDays" marca días del calendario: "date" como YYYY-MM-DD local y "status" uno de trained, rest, skipped, active.
- "category" es uno de chest, back, legs, shoulders, arms, core, full_body, cardio; "equipment" uno de barbell, dumbbell, machine, cable, bodyweight, kettlebell, band, other.
- Pesos en kg. Los arrays pueden ir vacíos; omite lo que no tenga. Nunca inventes historial que no te haya descrito.`;

export const buildTrainingPrompt = (locale: Locale): string => {
  const example = JSON.stringify(TRAINING_EXAMPLE, null, 2);
  return locale === 'es'
    ? `Eres un asistente que genera un archivo de entrenamiento para metri (una app de entrenamiento). Entrevístame sobre mi historial: mis programas y sus fases, ejercicios, las sesiones que hice con sus pesos y repeticiones, y los días que entrené. Cuando tengas suficiente información, genera el JSON siguiendo exactamente estas reglas y este ejemplo.\n\n${RULES_ES}\n\nEjemplo:\n${example}`
    : `You are an assistant that writes a training file for metri (a training app). Interview me about my history: my programs and their phases, exercises, the sessions I did with their weights and reps, and the days I trained. Once you have enough information, produce the JSON following exactly these rules and this example.\n\n${RULES_EN}\n\nExample:\n${example}`;
};
