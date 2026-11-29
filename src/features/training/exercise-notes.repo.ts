import { and, eq, inArray, isNotNull } from 'drizzle-orm';

import { db } from '@/db/client';
import { appMeta, exerciseNotes, exerciseSettings } from '@/db/schema';
import { randomId } from '@/lib/crypto';

/** Live query: the lifter's note for an exercise (zero or one row). */
export const exerciseNoteQuery = (userId: string, exerciseId: string) =>
  db
    .select({ note: exerciseNotes.note })
    .from(exerciseNotes)
    .where(and(eq(exerciseNotes.userId, userId), eq(exerciseNotes.exerciseId, exerciseId)))
    .limit(1);

/** Live query: which of these exercises carry a note (the session strip marks them). */
export const notedExercisesQuery = (userId: string, exerciseIds: string[]) =>
  db
    .select({ exerciseId: exerciseNotes.exerciseId })
    .from(exerciseNotes)
    .where(and(eq(exerciseNotes.userId, userId), inArray(exerciseNotes.exerciseId, exerciseIds)));

/** Create or replace the note (empty string deletes it). */
export const saveExerciseNote = (userId: string, exerciseId: string, note: string): void => {
  const clean = note.trim();
  if (!clean) {
    db.delete(exerciseNotes)
      .where(and(eq(exerciseNotes.userId, userId), eq(exerciseNotes.exerciseId, exerciseId)))
      .run();
    return;
  }
  db.insert(exerciseNotes)
    .values({ id: randomId(), userId, exerciseId, note: clean })
    .onConflictDoUpdate({
      target: [exerciseNotes.userId, exerciseNotes.exerciseId],
      set: { note: clean, updatedAt: new Date() },
    })
    .run();
};

/** Local-only bookmark (`app_meta` never syncs): this user's retired badges are in their notes. */
const badgesNotedKey = (userId: string) => `exercise_badges_noted:${userId}`;

/** One readable line from what an older build stored as an exercise's badges. */
const badgeLine = (badges: unknown): string =>
  (Array.isArray(badges) ? badges : [])
    .filter((b): b is string => typeof b === 'string')
    .map((b) => b.trim())
    .filter(Boolean)
    .join(' · ');

/**
 * An exercise's own badges are retired — a cue is the routine's, on its slot —
 * so what a lifter typed there ("BENCH 30° · PIN 7") joins that exercise's
 * personal note as one line, once per user on this device. Notes are local, so
 * every device copies its own and the synced column stays as it was. A user
 * with nothing to copy yet is looked at again next time (a sync may still bring
 * the rows down), and a line the note already holds is never added twice.
 * Returns how many notes changed.
 */
export const noteRetiredBadges = (userId: string): number => {
  const key = badgesNotedKey(userId);
  if (db.select().from(appMeta).where(eq(appMeta.key, key)).all().length) return 0;
  const pending = db
    .select({ exerciseId: exerciseSettings.exerciseId, badges: exerciseSettings.badges })
    .from(exerciseSettings)
    .where(and(eq(exerciseSettings.userId, userId), isNotNull(exerciseSettings.badges)))
    .all()
    .map((row) => ({ exerciseId: row.exerciseId, line: badgeLine(row.badges) }))
    .filter((row) => row.line);
  if (!pending.length) return 0;
  let changed = 0;
  db.transaction(() => {
    for (const { exerciseId, line } of pending) {
      const note = exerciseNoteQuery(userId, exerciseId).all()[0]?.note ?? '';
      if (note.split('\n').some((held) => held.trim() === line)) continue;
      saveExerciseNote(userId, exerciseId, note ? `${note}\n${line}` : line);
      changed++;
    }
    db.insert(appMeta)
      .values({ key, value: String(changed) })
      .onConflictDoNothing()
      .run();
  });
  return changed;
};
