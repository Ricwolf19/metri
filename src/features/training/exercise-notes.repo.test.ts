import { beforeEach, describe, expect, it, vi } from 'vitest';

import { eq } from 'drizzle-orm';

import { appMeta, exerciseNotes, exerciseSettings } from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { exerciseNoteQuery, noteRetiredBadges, saveExerciseNote } =
  await import('./exercise-notes.repo');

const getExerciseNote = (userId: string, exerciseId: string): string | null =>
  exerciseNoteQuery(userId, exerciseId).all()[0]?.note ?? null;

describe('exercise notes', () => {
  beforeEach(() => {
    db.delete(exerciseNotes).run();
  });

  it('saves one note per (user, exercise) and replaces it', () => {
    saveExerciseNote('u1', 'deadlift', '  mixed grip over 140  ');
    expect(getExerciseNote('u1', 'deadlift')).toBe('mixed grip over 140');
    expect(db.select().from(exerciseNotes).all()).toHaveLength(1);

    saveExerciseNote('u1', 'deadlift', 'use straps');
    expect(getExerciseNote('u1', 'deadlift')).toBe('use straps');
    expect(db.select().from(exerciseNotes).all()).toHaveLength(1);
  });

  it('empty note deletes it; other users and exercises are untouched', () => {
    saveExerciseNote('u1', 'deadlift', 'cue');
    saveExerciseNote('u2', 'deadlift', 'other lifter');
    saveExerciseNote('u1', 'squat', 'another exercise');

    saveExerciseNote('u1', 'deadlift', '   ');

    expect(getExerciseNote('u1', 'deadlift')).toBeNull();
    expect(getExerciseNote('u2', 'deadlift')).toBe('other lifter');
    expect(getExerciseNote('u1', 'squat')).toBe('another exercise');
  });
});

describe('noteRetiredBadges', () => {
  /** An exercise's own badges, as an older build saved them. */
  const saved = (userId: string, exerciseId: string, badges: string[]) =>
    db
      .insert(exerciseSettings)
      .values({ id: crypto.randomUUID(), userId, exerciseId, badges })
      .run();

  beforeEach(() => {
    db.delete(exerciseNotes).run();
    db.delete(exerciseSettings).run();
    db.delete(appMeta).run();
  });

  it("moves an exercise's badges into its note as one line, once", () => {
    saveExerciseNote('u1', 'bench', 'left shoulder nags');
    saved('u1', 'bench', ['BENCH 30°', 'PIN 7']);
    saved('u1', 'leg-press', ['SEAT 4']);

    expect(noteRetiredBadges('u1')).toBe(2);

    expect(getExerciseNote('u1', 'bench')).toBe('left shoulder nags\nBENCH 30° · PIN 7');
    expect(getExerciseNote('u1', 'leg-press')).toBe('SEAT 4');
    // Done for this user: a line the lifter then deletes never comes back.
    saveExerciseNote('u1', 'leg-press', '');
    expect(noteRetiredBadges('u1')).toBe(0);
    expect(getExerciseNote('u1', 'leg-press')).toBeNull();
    // The synced column is wire format and stays as it was.
    const [row] = db
      .select()
      .from(exerciseSettings)
      .where(eq(exerciseSettings.exerciseId, 'leg-press'))
      .all();
    expect(row.badges).toEqual(['SEAT 4']);
  });

  it('never adds a line the note already holds', () => {
    saveExerciseNote('u1', 'bench', 'BENCH 30° · PIN 7\nslow eccentric');
    saved('u1', 'bench', ['BENCH 30°', 'PIN 7']);

    expect(noteRetiredBadges('u1')).toBe(0);

    expect(getExerciseNote('u1', 'bench')).toBe('BENCH 30° · PIN 7\nslow eccentric');
  });

  it('copies per user, and looks again while a user had nothing to copy', () => {
    saved('u2', 'bench', ['WIDE']);

    expect(noteRetiredBadges('u1')).toBe(0);
    expect(getExerciseNote('u2', 'bench')).toBeNull();

    // Badges a sync brings down afterwards still arrive; blank ones are dropped.
    saved('u1', 'bench', [' ', 'PAUSA']);
    expect(noteRetiredBadges('u1')).toBe(1);
    expect(getExerciseNote('u1', 'bench')).toBe('PAUSA');
  });
});
