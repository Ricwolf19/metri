import { eq, getTableColumns } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  bodyGoals,
  bodyMeasurements,
  bodyMetrics,
  calculationHistory,
  customFoods,
  exerciseNotes,
  exerciseSettings,
  foodBarcodes,
  foodFavorites,
  foodLogs,
  exercises,
  programs,
  progressCheckins,
  progressPhotos,
  recipeItems,
  recipes,
  reminders,
  routines,
  savedMealItems,
  savedMeals,
  setLogs,
  trainingDays,
  userPrograms,
  users,
  warmupRoutines,
  waterLogs,
  weekConfigs,
  workoutDayExercises,
  workoutDays,
  workoutLogs,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

import type { ImportTable } from './validate-import';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { importJsonText, importUserData } = await import('./import');
const { FOOD_TABLES, IMPORT_TABLES, TIMESTAMPS, TRAINING_TABLES, validateImport } =
  await import('./validate-import');
const { buildExport } = await import('./export-data');
const { TRAINING_EXAMPLE } = await import('./import-prompt');
const { ownProgramsQuery, recommendedProgramsQuery } =
  await import('@/features/training/programs.repo');

const U1 = 'u-src';
const U2 = 'u-dst';

/** Builder fixture: a minimal but complete one-slot program world for `userId`. */
const seedWorld = (userId: string) => {
  db.insert(users).values({ id: userId, email: null, authKind: 'local' }).run();
  // Catalog (seeded, userId NULL) + one custom exercise owned by the user.
  db.insert(exercises)
    .values({ id: 'barbell-back-squat', name: 'Squat', category: 'legs', isCustom: false })
    .onConflictDoNothing()
    .run();
  db.insert(exercises)
    .values({ id: `${userId}-custom`, name: 'My Move', category: 'core', isCustom: true, userId })
    .run();
  db.insert(programs)
    .values({ id: `${userId}-p`, name: 'P', isCustom: true, userId })
    .run();
  db.insert(routines)
    .values({ id: `${userId}-r`, programId: `${userId}-p`, name: 'R', orderIndex: 1 })
    .run();
  db.insert(workoutDays)
    .values({ id: `${userId}-d`, routineId: `${userId}-r`, name: 'D', orderIndex: 1 })
    .run();
  db.insert(workoutDayExercises)
    .values({
      id: `${userId}-s`,
      workoutDayId: `${userId}-d`,
      exerciseId: `${userId}-custom`,
      orderIndex: 1,
      alternativeExerciseIds: ['barbell-back-squat'],
    })
    .run();
  db.insert(weekConfigs)
    .values({
      id: `${userId}-w1`,
      workoutDayExerciseId: `${userId}-s`,
      weekNumber: 1,
      sets: 3,
      reps: 8,
      toFailure: false,
    })
    .run();
  db.insert(userPrograms)
    .values({ id: `${userId}-up`, userId, programId: `${userId}-p`, status: 'active' })
    .run();
  db.insert(workoutLogs)
    .values({
      id: `${userId}-log`,
      userId,
      userProgramId: `${userId}-up`,
      workoutDayId: `${userId}-d`,
      weekNumber: 1,
      status: 'completed',
      startedAt: new Date('2026-09-01T10:00:00Z'),
      completedAt: new Date('2026-09-01T11:00:00Z'),
      plannedSnapshot: [
        {
          slotId: `${userId}-s`,
          exerciseId: `${userId}-custom`,
          name: 'My Move',
          setGroups: [{ sets: 3, reps: 8 }],
          restSeconds: 120,
          badges: [],
          alternativeExerciseIds: ['barbell-back-squat'],
        },
      ],
    })
    .run();
  db.insert(setLogs)
    .values({
      id: `${userId}-set`,
      workoutLogId: `${userId}-log`,
      exerciseId: `${userId}-custom`,
      setNumber: 1,
      weightKg: 100,
      reps: 8,
    })
    .run();
  db.insert(trainingDays)
    .values({ id: `${userId}-td`, userId, date: '2026-09-01', status: 'trained' })
    .run();
};

const wipe = () => {
  for (const table of [
    exerciseSettings,
    setLogs,
    workoutLogs,
    trainingDays,
    weekConfigs,
    workoutDayExercises,
    workoutDays,
    routines,
    userPrograms,
    programs,
    exercises,
    users,
  ]) {
    db.delete(table).run();
  }
};

describe('validateImport against a real export', () => {
  // Shape/enum rejection tables live in validate-import.test.ts; this file
  // only proves the ACTUAL export output passes the gate.
  it('accepts a real export document', () => {
    wipe();
    seedWorld(U1);
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));
    expect(validateImport(doc)).toEqual({ ok: true });
  });
});

describe('buildExport — data freedom guarantees', () => {
  beforeEach(() => {
    wipe();
    db.delete(progressPhotos).run();
    db.delete(progressCheckins).run();
    seedWorld(U1);
  });

  it('ships photo metadata but never the on-device file paths', () => {
    db.insert(progressPhotos)
      .values({
        id: `${U1}-ph`,
        userId: U1,
        uri: 'file:///data/user/0/app/photo.jpg',
        thumbUri: 'file:///data/user/0/app/thumb.jpg',
        takenAt: new Date('2026-09-01T08:00:00Z'),
        weightKg: 80.5,
        note: 'morning',
      })
      .run();

    const doc = JSON.parse(JSON.stringify(buildExport(U1)));

    expect(doc.exportVersion).toBe(11);
    expect(doc.data.progressPhotos).toHaveLength(1);
    const [photo] = doc.data.progressPhotos;
    // The weight/date timeline is extractable...
    expect(photo).toMatchObject({ weightKg: 80.5, note: 'morning' });
    // ...while the binaries and their device paths stay on the device.
    expect(photo).not.toHaveProperty('uri');
    expect(photo).not.toHaveProperty('thumbUri');
    expect(JSON.stringify(doc)).not.toContain('file:///');
  });

  it("ships the check-ins and each clip's pose, kind and length, still without a path", () => {
    db.insert(progressCheckins)
      .values({ id: `${U1}-c`, userId: U1, date: '2026-11-10' })
      .run();
    db.insert(progressPhotos)
      .values({
        id: `${U1}-clip`,
        userId: U1,
        checkinId: `${U1}-c`,
        kind: 'video',
        pose: 'front',
        durationMs: 9000,
        uri: 'file:///data/user/0/app/files/progress/clip.mp4',
        thumbUri: 'file:///data/user/0/app/files/progress/clip_thumb.jpg',
        takenAt: new Date('2026-11-10T08:00:00Z'),
      })
      .run();

    const doc = JSON.parse(JSON.stringify(buildExport(U1)));

    expect(doc.data.progressCheckins).toEqual([{ id: `${U1}-c`, date: '2026-11-10', note: null }]);
    expect(doc.data.progressPhotos[0]).toMatchObject({
      checkinId: `${U1}-c`,
      kind: 'video',
      pose: 'front',
      durationMs: 9000,
    });
    expect(JSON.stringify(doc)).not.toContain('file:///');
    expect(validateImport(doc)).toEqual({ ok: true });
  });

  it('round-trips into another LOCAL user — export never requires an account', () => {
    const local2 = 'u-local-2';
    db.insert(users).values({ id: local2, email: null, authKind: 'local' }).run();

    const doc = JSON.parse(JSON.stringify(buildExport(U1)));
    expect(validateImport(doc)).toEqual({ ok: true });
    const summary = importUserData(local2, doc);

    expect(summary.programs).toBe(1);
    const [prog] = db.select().from(programs).where(eq(programs.userId, local2)).all();
    expect(prog.id).not.toBe(`${U1}-p`);
  });

  it('still imports a v2 file, which has no progressPhotos key', () => {
    const v3 = JSON.parse(JSON.stringify(buildExport(U1)));
    const { progressPhotos: _dropped, ...data } = v3.data;
    const v2 = { ...v3, exportVersion: 2, data };

    expect(validateImport(v2)).toEqual({ ok: true });
    expect(importUserData(U1, v2).programs).toBe(1);
  });
});

describe('body tables round-trip', () => {
  const goal = (id: string, userId: string, endedAt: Date | null = null) => ({
    id,
    userId,
    phase: 'cut' as const,
    startDate: '2026-09-01',
    startWeightKg: 80,
    rateKgPerWeek: -0.4,
    durationWeeks: 12,
    checkinWeekday: 2,
    targetKcal: 2200,
    proteinG: 150,
    fatG: 60,
    carbsG: 265,
    endedAt,
  });

  beforeEach(() => {
    wipe();
    db.delete(bodyMeasurements).run();
    db.delete(bodyGoals).run();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: 'b@b.co', authKind: 'remote' }).run();
  });

  it('carries tape measurements and the running phase to the importer', () => {
    db.insert(bodyMeasurements)
      .values({ id: 'm1', userId: U1, date: '2026-09-01', site: 'waist', valueCm: 84 })
      .run();
    db.insert(bodyGoals).values(goal('g1', U1)).run();

    const summary = importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    expect(summary.bodyMeasurements).toBe(1);
    expect(summary.bodyGoals).toBe(1);
    const [m] = db.select().from(bodyMeasurements).where(eq(bodyMeasurements.userId, U2)).all();
    expect(m).toMatchObject({ site: 'waist', valueCm: 84 });
    const [g] = db.select().from(bodyGoals).where(eq(bodyGoals.userId, U2)).all();
    expect(g.endedAt).toBeNull(); // nothing was running, so the imported phase stays active
  });

  it('closes an imported active phase when the importer already has one running', () => {
    db.insert(bodyGoals).values(goal('g-src', U1)).run();
    db.insert(bodyGoals).values(goal('g-own', U2)).run();

    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    const rows = db.select().from(bodyGoals).where(eq(bodyGoals.userId, U2)).all();
    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => r.endedAt == null).map((r) => r.id)).toEqual(['g-own']);
  });

  it('keeps an existing measurement over the file for the same day and site', () => {
    db.insert(bodyMeasurements)
      .values({ id: 'src', userId: U1, date: '2026-09-01', site: 'waist', valueCm: 90 })
      .run();
    db.insert(bodyMeasurements)
      .values({ id: 'own', userId: U2, date: '2026-09-01', site: 'waist', valueCm: 84 })
      .run();

    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    const rows = db.select().from(bodyMeasurements).where(eq(bodyMeasurements.userId, U2)).all();
    expect(rows).toHaveLength(1);
    expect(rows[0].valueCm).toBe(84);
  });
});

describe('importUserData round-trip', () => {
  beforeEach(() => {
    wipe();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: 'b@b.co', authKind: 'remote' }).run();
    // The catalog row exists on the destination too (seeded on every device).
  });

  it('recreates the tree under the importer with fresh ids and remapped refs', () => {
    // Arrange: serialize exactly like the real file (Dates → ISO strings).
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));

    // Act
    const summary = importUserData(U2, doc);

    // Assert: one of each row landed, owned by U2, with regenerated ids.
    expect(summary.programs).toBe(1);
    expect(summary.setLogs).toBe(1);
    const [prog] = db.select().from(programs).where(eq(programs.userId, U2)).all();
    expect(prog).toBeTruthy();
    expect(prog.id).not.toBe(`${U1}-p`);

    const [log] = db.select().from(workoutLogs).where(eq(workoutLogs.userId, U2)).all();
    expect(log.userId).toBe(U2);
    // Timestamps revived from ISO strings.
    expect(log.startedAt).toBeInstanceOf(Date);

    // FK remap reaches INSIDE JSON: the snapshot's custom-exercise id is fresh,
    // while the seeded catalog id passes through untouched.
    const snap = log.plannedSnapshot?.[0];
    expect(snap?.exerciseId).not.toBe(`${U1}-custom`);
    expect(snap?.alternativeExerciseIds).toEqual(['barbell-back-squat']);

    const [set] = db.select().from(setLogs).where(eq(setLogs.workoutLogId, log.id)).all();
    expect(set.exerciseId).toBe(snap?.exerciseId);

    // Source user's rows are untouched.
    const [srcLog] = db.select().from(workoutLogs).where(eq(workoutLogs.userId, U1)).all();
    expect(srcLog.id).toBe(`${U1}-log`);
  });

  // The pick rides on the enrollment row as-is: no version bump, and an older
  // file (no key) imports as unset, which resolves to the program's default.
  it("carries the enrollment's effort logging to the importer", () => {
    db.update(userPrograms)
      .set({ effortMode: 'free' })
      .where(eq(userPrograms.id, `${U1}-up`))
      .run();
    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));
    const [up] = db.select().from(userPrograms).where(eq(userPrograms.userId, U2)).all();
    expect(up.effortMode).toBe('free');
  });

  it('skips training days already logged on the same date', () => {
    db.insert(trainingDays)
      .values({ id: 'existing', userId: U2, date: '2026-09-01', status: 'rest' })
      .run();
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));

    importUserData(U2, doc);

    const rows = db.select().from(trainingDays).where(eq(trainingDays.userId, U2)).all();
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('rest'); // the pre-existing row wins
  });
});

describe('importUserData — food tables', () => {
  beforeEach(() => {
    wipe();
    db.delete(foodLogs).run();
    db.delete(customFoods).run();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: 'b@b.co', authKind: 'remote' }).run();
  });

  // The risky link in the whole import: a log points at a custom food by id, and
  // every id is regenerated on the way in. If the rewrite misses this one, the
  // log survives pointing at the EXPORTER's food — another user's row.
  it('repoints a log at the importer copy of its custom food', () => {
    db.insert(customFoods)
      .values({ id: 'f-src', userId: U1, name: 'Protein bar', kcal: 200, proteinG: 20 })
      .run();
    db.insert(foodLogs)
      .values({
        id: 'l-src',
        userId: U1,
        date: '2026-09-20',
        meal: 'snack',
        foodId: 'f-src',
        name: 'Protein bar',
        kcal: 200,
      })
      .run();

    const summary = importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    expect(summary.customFoods).toBe(1);
    expect(summary.foodLogs).toBe(1);
    const [food] = db.select().from(customFoods).where(eq(customFoods.userId, U2)).all();
    const [log] = db.select().from(foodLogs).where(eq(foodLogs.userId, U2)).all();
    expect(food.id).not.toBe('f-src');
    expect(log.foodId).toBe(food.id);
  });

  // Catalogue foods are not rows in this database, so their ids are not the
  // importer's to rewrite — a remapped slug would point at nothing.
  it('leaves a catalogue reference untouched', () => {
    db.insert(foodLogs)
      .values({
        id: 'l-cat',
        userId: U1,
        date: '2026-09-20',
        meal: 'lunch',
        foodId: 'catalog:chicken-breast',
        name: 'Chicken breast',
        kcal: 165,
      })
      .run();

    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    const [log] = db.select().from(foodLogs).where(eq(foodLogs.userId, U2)).all();
    expect(log.foodId).toBe('catalog:chicken-breast');
  });

  it('carries the water and an Other entry of a v9 backup to the importer', () => {
    db.delete(waterLogs).run();
    db.insert(waterLogs).values({ id: 'w-src', userId: U1, date: '2026-09-20', ml: 500 }).run();
    db.insert(foodLogs)
      .values({
        id: 'l-o',
        userId: U1,
        date: '2026-09-20',
        meal: 'other',
        name: 'Shake',
        kcal: 120,
      })
      .run();

    const summary = importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    expect(summary.waterLogs).toBe(1);
    const [drink] = db.select().from(waterLogs).where(eq(waterLogs.userId, U2)).all();
    expect(drink).toMatchObject({ date: '2026-09-20', ml: 500 });
    expect(drink.id).not.toBe('w-src');
    const [log] = db.select().from(foodLogs).where(eq(foodLogs.userId, U2)).all();
    expect(log.meal).toBe('other');
  });
});

describe('importUserData — local-only tables (v5)', () => {
  beforeEach(() => {
    wipe();
    db.delete(exerciseNotes).run();
    db.delete(calculationHistory).run();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: null, authKind: 'local' }).run();
    db.insert(exerciseNotes)
      .values([
        { id: 'n-custom', userId: U1, exerciseId: `${U1}-custom`, note: 'slow eccentric' },
        { id: 'n-cat', userId: U1, exerciseId: 'barbell-back-squat', note: 'belt above 140' },
      ])
      .run();
    db.insert(calculationHistory)
      .values({
        id: 'c1',
        userId: U1,
        calcId: 'tdee',
        inputs: { weight: 80 },
        primaryValue: '2450 kcal',
      })
      .run();
  });

  const notesOf = (userId: string) =>
    db.select().from(exerciseNotes).where(eq(exerciseNotes.userId, userId)).all();

  it('round-trips notes and calculator history, repointing a note at the imported custom exercise', () => {
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));
    expect(validateImport(doc)).toEqual({ ok: true });

    const summary = importUserData(U2, doc);

    expect(summary.exerciseNotes).toBe(2);
    expect(summary.calculationHistory).toBe(1);
    const [custom] = db.select().from(exercises).where(eq(exercises.userId, U2)).all();
    const notes = notesOf(U2);
    expect(notes.find((n) => n.note === 'slow eccentric')?.exerciseId).toBe(custom.id);
    expect(notes.find((n) => n.note === 'belt above 140')?.exerciseId).toBe('barbell-back-squat');
    expect(notes.every((n) => !['n-custom', 'n-cat'].includes(n.id))).toBe(true);
    const [calc] = db
      .select()
      .from(calculationHistory)
      .where(eq(calculationHistory.userId, U2))
      .all();
    expect(calc).toMatchObject({ calcId: 'tdee', primaryValue: '2450 kcal' });
  });

  // Its NOT NULL `inputs` missing, the run passed validation and threw inside the transaction:
  // "the import failed" and a telemetry report, for a file that is simply wrong.
  it('names a calculator run without its inputs as a bad file, writing nothing', () => {
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));
    delete doc.data.calculationHistory[0].inputs;

    expect(importJsonText(U2, JSON.stringify(doc))).toEqual({ ok: false, reason: 'invalid' });
    expect(db.select().from(programs).where(eq(programs.userId, U2)).all()).toEqual([]);
  });

  it('keeps the note already on the device for the same exercise', () => {
    db.insert(exerciseNotes)
      .values({ id: 'own', userId: U2, exerciseId: 'barbell-back-squat', note: 'mine' })
      .run();

    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    const squat = notesOf(U2).filter((n) => n.exerciseId === 'barbell-back-squat');
    expect(squat.map((n) => n.note)).toEqual(['mine']);
  });

  it('round-trips exercise settings with their load config, repointed at the imported custom exercise', () => {
    const load = { kind: 'dumbbell' as const, perHandKg: 30, hands: 2 as const };
    db.insert(exerciseSettings)
      .values([
        { id: 'es-custom', userId: U1, exerciseId: `${U1}-custom`, restSeconds: 90, load },
        { id: 'es-cat', userId: U1, exerciseId: 'barbell-back-squat', restSeconds: 180 },
      ])
      .run();
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));
    expect(doc.exportVersion).toBe(11);
    expect(validateImport(doc)).toEqual({ ok: true });

    const summary = importUserData(U2, doc);

    expect(summary.exerciseSettings).toBe(2);
    const [custom] = db.select().from(exercises).where(eq(exercises.userId, U2)).all();
    const mine = db.select().from(exerciseSettings).where(eq(exerciseSettings.userId, U2)).all();
    expect(mine.find((s) => s.restSeconds === 90)).toMatchObject({ exerciseId: custom.id, load });
    expect(mine.find((s) => s.restSeconds === 180)?.exerciseId).toBe('barbell-back-squat');
    expect(mine.every((s) => !['es-custom', 'es-cat'].includes(s.id))).toBe(true);
  });

  it('keeps the setting already on the device for the same exercise', () => {
    db.insert(exerciseSettings)
      .values({ id: 'theirs', userId: U1, exerciseId: 'barbell-back-squat', restSeconds: 180 })
      .run();
    db.insert(exerciseSettings)
      .values({ id: 'own', userId: U2, exerciseId: 'barbell-back-squat', restSeconds: 60 })
      .run();

    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    const squat = db
      .select()
      .from(exerciseSettings)
      .where(eq(exerciseSettings.userId, U2))
      .all()
      .filter((s) => s.exerciseId === 'barbell-back-squat');
    expect(squat.map((s) => s.restSeconds)).toEqual([60]);
  });

  it('still accepts a v4 file, which has neither key', () => {
    const v5 = JSON.parse(JSON.stringify(buildExport(U1)));
    const { exerciseNotes: _n, calculationHistory: _c, ...data } = v5.data;
    const v4 = { ...v5, exportVersion: 4, data };

    expect(validateImport(v4)).toEqual({ ok: true });
    expect(importUserData(U2, v4).exerciseNotes).toBe(0);
  });
});

describe('warm-up routines (v8)', () => {
  beforeEach(() => {
    wipe();
    db.delete(warmupRoutines).run();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: null, authKind: 'local' }).run();
    // One metri ships (no owner) beside one of the lifter's own.
    db.insert(warmupRoutines)
      .values([
        {
          id: 'shipped-ramp',
          userId: null,
          kind: 'warmup',
          name: 'RAMP',
          steps: [{ name: 'Bike' }],
          isCustom: false,
        },
        {
          id: 'own-hips',
          userId: U1,
          kind: 'mobility',
          name: 'My hips',
          steps: [{ name: 'Cat-cow', detail: '10 slow' }],
          orderIndex: 100,
          isCustom: true,
        },
      ])
      .run();
  });

  // Before v8 a lifter's own routines were in no file at all.
  it("exports the lifter's own routines and never the shipped ones", () => {
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));
    expect(doc.data.warmupRoutines.map((r: { id: string }) => r.id)).toEqual(['own-hips']);
    expect(validateImport(doc)).toEqual({ ok: true });
  });

  it("lands them as the importer's own, editable copy", () => {
    const summary = importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    expect(summary.warmupRoutines).toBe(1);
    const [mine] = db.select().from(warmupRoutines).where(eq(warmupRoutines.userId, U2)).all();
    expect(mine).toMatchObject({
      kind: 'mobility',
      name: 'My hips',
      isCustom: true,
      orderIndex: 100,
      steps: [{ name: 'Cat-cow', detail: '10 slow' }],
    });
    expect(mine.id).not.toBe('own-hips');
  });

  // With no owner a routine reads as one metri ships: never editable, never deletable.
  it('never lands one as shipped, whatever the file says', () => {
    importUserData(U2, {
      data: {
        warmupRoutines: [
          { id: 'w', userId: null, isCustom: false, kind: 'warmup', name: 'Fake', steps: [] },
        ],
      },
    });
    const [row] = db.select().from(warmupRoutines).where(eq(warmupRoutines.name, 'Fake')).all();
    expect(row).toMatchObject({ userId: U2, isCustom: true });
  });
});

describe('module scopes', () => {
  beforeEach(() => {
    wipe();
    db.delete(foodLogs).run();
    db.delete(customFoods).run();
    db.delete(bodyMetrics).run();
    db.delete(warmupRoutines).run();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: null, authKind: 'local' }).run();
    db.insert(foodLogs)
      .values({ id: 'l1', userId: U1, date: '2026-09-20', meal: 'lunch', name: 'Rice', kcal: 200 })
      .run();
    db.insert(bodyMetrics).values({ id: 'b1', userId: U1, date: '2026-09-20', weightKg: 80 }).run();
  });

  const keysOf = (scope: 'training' | 'food') =>
    Object.keys(JSON.parse(JSON.stringify(buildExport(U1, scope))).data).sort();

  it('exports exactly the tables each module reads', () => {
    expect(keysOf('training')).toEqual([...TRAINING_TABLES].sort());
    expect(keysOf('food')).toEqual([...FOOD_TABLES].sort());
  });

  it('carries no profile in a module file, while the full backup still does', () => {
    expect(buildExport(U1, 'training').profile).toBeNull();
    expect(buildExport(U1, 'food').profile).toBeNull();
    expect(buildExport(U1).profile).not.toBeNull();
  });

  it('reads only the training from a full backup', () => {
    expect(importJsonText(U2, JSON.stringify(buildExport(U1)), TRAINING_TABLES)).toMatchObject({
      ok: true,
    });

    expect(db.select().from(programs).where(eq(programs.userId, U2)).all()).toHaveLength(1);
    expect(db.select().from(setLogs).all()).toHaveLength(2);
    expect(db.select().from(foodLogs).where(eq(foodLogs.userId, U2)).all()).toEqual([]);
    expect(db.select().from(bodyMetrics).where(eq(bodyMetrics.userId, U2)).all()).toEqual([]);
  });

  it('answers empty for a file with no training in it', () => {
    const food = JSON.stringify(buildExport(U1, 'food'));
    expect(importJsonText(U2, food, TRAINING_TABLES)).toEqual({ ok: false, reason: 'empty' });
  });

  it("imports a backup's training even when one of its food rows is broken", () => {
    const doc = JSON.parse(JSON.stringify(buildExport(U1)));
    doc.data.foodLogs[0].meal = 'brunch';

    expect(importJsonText(U2, JSON.stringify(doc))).toMatchObject({ ok: false, reason: 'invalid' });
    expect(importJsonText(U2, JSON.stringify(doc), TRAINING_TABLES)).toMatchObject({ ok: true });
  });

  it('reads a file saved with a BOM, and names what is wrong with the others', () => {
    const training = JSON.stringify(buildExport(U1, 'training'));
    expect(importJsonText(U2, `\uFEFF${training}`, TRAINING_TABLES)).toMatchObject({ ok: true });
    expect(importJsonText(U2, 'not json')).toEqual({ ok: false, reason: 'invalid' });
    const future = JSON.stringify({ app: 'metri', exportVersion: 99, data: {} });
    expect(importJsonText(U2, future)).toEqual({ ok: false, reason: 'version' });
  });
});

describe("the diary's shortcuts in the full backup", () => {
  beforeEach(() => {
    wipe();
    for (const table of [
      foodLogs,
      customFoods,
      foodFavorites,
      savedMeals,
      savedMealItems,
      recipes,
      recipeItems,
    ]) {
      db.delete(table).run();
    }
    db.insert(users).values({ id: U1, email: null, authKind: 'local' }).run();
    db.insert(users).values({ id: U2, email: null, authKind: 'local' }).run();
    db.insert(customFoods)
      .values({ id: 'f-tinga', userId: U1, name: 'Tinga', kcal: 120, servingG: 200 })
      .run();
    db.insert(recipes)
      .values({ id: 'r-tinga', userId: U1, name: 'Tinga', servings: 4, foodId: 'f-tinga' })
      .run();
    db.insert(recipeItems)
      .values({
        id: 'ri-1',
        userId: U1,
        recipeId: 'r-tinga',
        name: 'Chicken',
        grams: 500,
        kcal: 825,
      })
      .run();
    db.insert(savedMeals).values({ id: 'm-1', userId: U1, name: 'Usual' }).run();
    db.insert(savedMealItems)
      .values({ id: 'mi-1', userId: U1, savedMealId: 'm-1', name: 'Oats', grams: 60, kcal: 227 })
      .run();
    db.insert(foodFavorites).values({ id: 'fav-1', userId: U1, foodId: 'f-tinga' }).run();
    db.insert(foodFavorites).values({ id: 'fav-2', userId: U1, foodId: 'oats-raw' }).run();
  });

  it('exports every one of them, in the food file and the full backup', () => {
    for (const scope of ['all', 'food'] as const) {
      const { data } = JSON.parse(JSON.stringify(buildExport(U1, scope)));
      expect(data.recipes).toHaveLength(1);
      expect(data.recipeItems).toHaveLength(1);
      expect(data.savedMeals).toHaveLength(1);
      expect(data.savedMealItems).toHaveLength(1);
      expect(data.foodFavorites).toHaveLength(2);
    }
  });

  it("restores them as the importer's, every link pointing at the fresh rows", () => {
    expect(importJsonText(U2, JSON.stringify(buildExport(U1)))).toMatchObject({ ok: true });

    const [food] = db.select().from(customFoods).where(eq(customFoods.userId, U2)).all();
    const [recipe] = db.select().from(recipes).where(eq(recipes.userId, U2)).all();
    const [item] = db.select().from(recipeItems).where(eq(recipeItems.userId, U2)).all();
    const [meal] = db.select().from(savedMeals).where(eq(savedMeals.userId, U2)).all();
    const [mealItem] = db.select().from(savedMealItems).where(eq(savedMealItems.userId, U2)).all();
    const stars = db.select().from(foodFavorites).where(eq(foodFavorites.userId, U2)).all();

    expect(recipe.id).not.toBe('r-tinga');
    expect(recipe.foodId).toBe(food.id);
    expect(item.recipeId).toBe(recipe.id);
    expect(mealItem.savedMealId).toBe(meal.id);
    expect(stars.map((s) => s.foodId).sort()).toEqual([food.id, 'oats-raw'].sort());
  });

  it('keeps a star already on the device rather than failing on it', () => {
    db.insert(foodFavorites).values({ id: 'mine', userId: U2, foodId: 'oats-raw' }).run();
    const food = JSON.stringify(buildExport(U1, 'food'));
    expect(importJsonText(U2, food, FOOD_TABLES)).toMatchObject({ ok: true });
    const stars = db.select().from(foodFavorites).where(eq(foodFavorites.userId, U2)).all();
    expect(stars.filter((s) => s.foodId === 'oats-raw')).toHaveLength(1);
  });
});

describe("what a file creates is the importer's own", () => {
  beforeEach(() => {
    wipe();
    db.insert(users).values({ id: U2, email: null, authKind: 'local' }).run();
  });

  // The old prompt's skeleton wrote exercises and programs with no owner: they landed as a
  // catalog exercise and a "Recommended" program, neither editable nor deletable.
  it('owns an AI-written exercise and template, filed under the own programs', () => {
    importUserData(U2, {
      data: {
        exercises: [{ id: 'e', name: 'Landmine press', category: 'shoulders' }],
        programs: [{ id: 'p', name: 'Mine' }],
      },
    });

    const [ex] = db.select().from(exercises).where(eq(exercises.name, 'Landmine press')).all();
    expect(ex).toMatchObject({ userId: U2, isCustom: true });
    expect(
      ownProgramsQuery(U2)
        .all()
        .map((p) => p.name),
    ).toEqual(['Mine']);
    expect(recommendedProgramsQuery().all()).toEqual([]);
  });

  // NOT NULL owner left out by the file: it threw a raw SQLite error for the whole import.
  it('owns a row whose file left the owner out', () => {
    importUserData(U2, {
      data: { userPrograms: [{ id: 'up', programId: 'p', status: 'completed' }] },
    });
    expect(db.select().from(userPrograms).where(eq(userPrograms.userId, U2)).all()).toHaveLength(1);
  });

  it("imports the training AI prompt's own example", () => {
    const outcome = importJsonText(U2, JSON.stringify(TRAINING_EXAMPLE), TRAINING_TABLES);

    expect(outcome).toMatchObject({ ok: true });
    expect(
      ownProgramsQuery(U2)
        .all()
        .map((p) => p.name),
    ).toEqual(['Strength block']);
    const [log] = db.select().from(workoutLogs).where(eq(workoutLogs.userId, U2)).all();
    expect(log).toMatchObject({ weekNumber: 1, status: 'completed' });
    expect(db.select().from(setLogs).where(eq(setLogs.workoutLogId, log.id)).all()).toHaveLength(1);
  });
});

describe('one running program', () => {
  beforeEach(() => {
    wipe();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: null, authKind: 'local' }).run();
  });

  const statusesOf = (userId: string) =>
    db
      .select({ status: userPrograms.status })
      .from(userPrograms)
      .where(eq(userPrograms.userId, userId))
      .all()
      .map((r) => r.status)
      .sort();

  // Two running enrollments: the Train tab showed whichever was newer, and the other kept
  // its schedule, its reminders' source and its settings' propagation alive in the dark.
  it("keeps the program running on the device and lands the file's abandoned", () => {
    db.insert(userPrograms)
      .values({ id: 'own-up', userId: U2, programId: `${U1}-p`, status: 'active' })
      .run();

    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));

    expect(statusesOf(U2)).toEqual(['abandoned', 'active']);
    const [own] = db.select().from(userPrograms).where(eq(userPrograms.id, 'own-up')).all();
    expect(own.status).toBe('active');
  });

  it("runs the file's program on a device that runs none", () => {
    importUserData(U2, JSON.parse(JSON.stringify(buildExport(U1))));
    expect(statusesOf(U2)).toEqual(['active']);
  });
});

describe('timestamps a file gets wrong', () => {
  beforeEach(() => {
    wipe();
    seedWorld(U1);
    db.insert(users).values({ id: U2, email: null, authKind: 'local' }).run();
  });

  /** The training export with its one session's fields replaced. */
  const trainingWith = (session: Record<string, unknown>): string => {
    const doc = JSON.parse(JSON.stringify(buildExport(U1, 'training')));
    Object.assign(doc.data.workoutLogs[0], session);
    return JSON.stringify(doc);
  };

  // The start became NULL on the way in and failed its NOT NULL inside the transaction:
  // "The import failed" and a telemetry report, for what is only a bad file.
  it.each([
    ['text', 'yesterday'],
    ['null', null],
  ])('refuses a session whose start is %s, writing nothing', (_, startedAt) => {
    expect(importJsonText(U2, trainingWith({ startedAt }), TRAINING_TABLES)).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(db.select().from(programs).where(eq(programs.userId, U2)).all()).toEqual([]);
  });

  // A finish that did not parse landed as NULL: the session lost its end without a word.
  it('refuses a finish it could only have dropped', () => {
    expect(importJsonText(U2, trainingWith({ completedAt: 'soon' }), TRAINING_TABLES)).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('lands a start given in epoch milliseconds as the same moment', () => {
    const at = Date.UTC(2026, 0, 5, 18);
    expect(importJsonText(U2, trainingWith({ startedAt: at }), TRAINING_TABLES)).toMatchObject({
      ok: true,
    });
    const [log] = db.select().from(workoutLogs).where(eq(workoutLogs.userId, U2)).all();
    expect(log.startedAt.getTime()).toBe(at);
  });

  // A timestamp column added to an imported table must join the check, or a value the file
  // gets wrong falls to NULL again.
  it('checks every timestamp the importer keeps, as the schema declares it', () => {
    const SCHEMA: Record<ImportTable, Parameters<typeof getTableColumns>[0]> = {
      exercises,
      programs,
      routines,
      workoutDays,
      workoutDayExercises,
      weekConfigs,
      userPrograms,
      workoutLogs,
      setLogs,
      trainingDays,
      reminders,
      bodyMetrics,
      bodyMeasurements,
      bodyGoals,
      customFoods,
      foodBarcodes,
      foodLogs,
      exerciseNotes,
      exerciseSettings,
      calculationHistory,
      warmupRoutines,
      waterLogs,
      foodFavorites,
      savedMeals,
      savedMealItems,
      recipes,
      recipeItems,
    };
    for (const table of IMPORT_TABLES) {
      const kept = Object.entries(getTableColumns(SCHEMA[table]))
        .filter(([, column]) => column.columnType === 'SQLiteTimestamp')
        .filter(([name]) => name !== 'createdAt' && name !== 'updatedAt')
        .map(([name, column]) => [name, column.notNull ? 'notNull' : 'nullable']);
      expect({ table, kept: Object.fromEntries(kept) }).toEqual({
        table,
        kept: TIMESTAMPS[table] ?? {},
      });
    }
  });
});
