import { and, eq, getTableColumns, inArray, isNull } from 'drizzle-orm';

import { db } from '@/db/client';
import {
  bodyGoals,
  bodyMeasurements,
  bodyMetrics,
  calculationHistory,
  customFoods,
  exerciseNotes,
  exerciseSettings,
  exercises,
  foodBarcodes,
  foodFavorites,
  foodLogs,
  programs,
  recipeItems,
  recipes,
  reminders,
  routines,
  savedMealItems,
  savedMeals,
  setLogs,
  trainingDays,
  userPrograms,
  warmupRoutines,
  waterLogs,
  weekConfigs,
  workoutDayExercises,
  workoutDays,
  workoutLogs,
} from '@/db/schema';
import { randomId } from '@/lib/crypto';

import { IMPORT_TABLES, validateImport, type ImportTable } from './validate-import';

// Parent-first (FK direction), same discipline as SYNC_TABLES.
const TABLES: Record<ImportTable, Parameters<typeof getTableColumns>[0]> = {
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

type Row = Record<string, unknown>;

/** Replace any string that matches an exported id — including inside JSON
 * payloads (planned snapshots, alternative-exercise lists) — with its fresh id.
 * Ids not present in the file (e.g. seeded exercises) pass through untouched. */
const remapDeep = (value: unknown, ids: Map<string, string>): unknown => {
  if (typeof value === 'string') return ids.get(value) ?? value;
  if (Array.isArray(value)) return value.map((v) => remapDeep(v, ids));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Row).map(([k, v]) => [k, remapDeep(v, ids)]));
  }
  return value;
};

/** A program a lifter can be running: the Train tab shows one, and only one may exist. */
const isRunning = (status: unknown): boolean =>
  status == null || status === 'active' || status === 'paused';

export type ImportSummary = Record<ImportTable, number>;

/** Additive, transactional restore into `userId` — contract in
 * @see src/features/plan/AGENTS.md (How a JSON import writes).
 * `tables` scopes it to one module's share of the file (the Train tab passes TRAINING_TABLES). */
export const importUserData = (
  userId: string,
  doc: { data: Partial<Record<ImportTable, Row[]>> },
  tables: readonly ImportTable[] = IMPORT_TABLES,
): ImportSummary => importRows(userId, doc, tables).summary;

/** `importUserData` plus the file id → fresh id map, for a caller that opens what it wrote
 * (a program received by QR goes through here — @see program-share.ts). */
export const importRows = (
  userId: string,
  doc: { data: Partial<Record<ImportTable, Row[]>> },
  tables: readonly ImportTable[] = IMPORT_TABLES,
): { summary: ImportSummary; ids: ReadonlyMap<string, string> } => {
  const data = doc.data;
  // Parent-first whatever order the caller named them in; a table outside the scope is never
  // read, and its ids stay out of the map, so nothing in scope is rewritten to point at it.
  const scope = IMPORT_TABLES.filter((t) => tables.includes(t));
  const ids = new Map<string, string>();
  for (const table of scope) {
    for (const row of data[table] ?? []) {
      if (typeof row.id === 'string') ids.set(row.id, randomId());
    }
  }

  const summary = Object.fromEntries(IMPORT_TABLES.map((t) => [t, 0])) as ImportSummary;

  db.transaction((tx) => {
    // A user has one ACTIVE phase (newest row with `endedAt` NULL). An import is
    // additive, so a second active phase arriving from a file is closed on the
    // way in rather than silently competing with the one already running.
    let hasActiveGoal =
      tx
        .select({ id: bodyGoals.id })
        .from(bodyGoals)
        .where(and(eq(bodyGoals.userId, userId), isNull(bodyGoals.endedAt)))
        .all().length > 0;
    // Same for the program: the one running on the device wins, and a file's own running
    // enrollment lands abandoned (its sessions stay, as abandoning always keeps them).
    let hasRunningProgram =
      tx
        .select({ id: userPrograms.id })
        .from(userPrograms)
        .where(
          and(eq(userPrograms.userId, userId), inArray(userPrograms.status, ['active', 'paused'])),
        )
        .all().length > 0;

    for (const table of scope) {
      const rows = data[table] ?? [];
      if (!rows.length) continue;
      const schema = TABLES[table];
      const columns = getTableColumns(schema);

      for (const raw of rows) {
        // A package code rides on one of the file's own foods; one whose food is not in the
        // file would point at nothing.
        if (table === 'foodBarcodes' && !ids.has(String(raw.customFoodId))) continue;
        const row = remapDeep(raw, ids) as Row;
        const value: Row = {};
        for (const [name, col] of Object.entries(columns)) {
          if (!(name in row)) continue;
          let v: unknown = row[name];
          // Timestamps serialize as ISO strings (or epoch-ms from AI-written
          // files); revive them into Dates for the driver. `validateImport` has
          // refused a kept one that does not parse (`TIMESTAMPS`): what is left to
          // fall to null here is a `createdAt`, which then reads as now.
          if (col.columnType === 'SQLiteTimestamp' && v != null && !(v instanceof Date)) {
            const d = new Date(v as string | number);
            v = Number.isNaN(d.getTime()) ? null : d;
          }
          value[name] = v;
        }
        // Ownership is never trusted from the file, nor left to it: a required owner is the
        // importer even when the file omits it. A nullable NULL stays NULL (an enrolled
        // copy's tree rows own nothing directly).
        if ('userId' in columns && (value.userId != null || columns.userId.notNull)) {
          value.userId = userId;
        }
        // What a file creates is the lifter's own. Without this, an AI-written exercise or
        // template (no `userId`, no `isCustom`) read as one metri ships: a catalog entry or a
        // "Recommended" program nobody could edit or delete. An enrolled copy's row stays as is.
        if (
          table === 'exercises' ||
          table === 'warmupRoutines' ||
          (table === 'programs' && value.userProgramId == null)
        ) {
          value.userId = userId;
          value.isCustom = true;
        }
        // Stamp now so premium sync sees the rows as fresh local changes.
        if ('updatedAt' in columns) value.updatedAt = new Date();
        if ('createdAt' in columns && !(value.createdAt instanceof Date)) {
          value.createdAt = new Date();
        }

        if (table === 'bodyGoals' && value.endedAt == null) {
          if (hasActiveGoal) value.endedAt = new Date();
          hasActiveGoal = true;
        }
        if (table === 'userPrograms' && isRunning(value.status)) {
          if (hasRunningProgram) value.status = 'abandoned';
          hasRunningProgram = true;
        }

        const insert = tx.insert(schema).values(value as never);
        // Unique per (user, date[, site]) — an existing day always wins over the file.
        // Same for a note or a setting: one per (user, exercise), and the one on the
        // device is the lifter's latest word. `exerciseId` already went through the id
        // map, so one on an imported custom exercise lands on the fresh copy (no conflict).
        // A package code is one per (user, code): the food the device already finds it by wins.
        // A star is one per (user, food): one already on a catalogue food stays as it is.
        if (
          table === 'foodFavorites' ||
          table === 'trainingDays' ||
          table === 'bodyMetrics' ||
          table === 'bodyMeasurements' ||
          table === 'exerciseNotes' ||
          table === 'exerciseSettings' ||
          table === 'foodBarcodes'
        ) {
          insert.onConflictDoNothing().run();
        } else insert.run();
        summary[table] += 1;
      }
    }
  });

  return { summary, ids };
};

export type JsonImportOutcome =
  { ok: true; rows: number } | { ok: false; reason: 'invalid' | 'version' | 'empty' };

/**
 * A picked .json file's text into `userId`, scoped to `tables`: parsed (a UTF-8 BOM some
 * editors write is not the file's fault), validated over the rows it will write, then
 * imported. `empty` is a valid file with nothing in scope — a food export picked on the
 * Train tab. Throws only when the write itself fails.
 */
export const importJsonText = (
  userId: string,
  text: string,
  tables: readonly ImportTable[] = IMPORT_TABLES,
): JsonImportOutcome => {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  const check = validateImport(raw, tables);
  if (!check.ok) return { ok: false, reason: check.reason };
  const doc = raw as { data: Partial<Record<ImportTable, Row[]>> };
  if (!tables.some((table) => doc.data[table]?.length)) return { ok: false, reason: 'empty' };
  const summary = importUserData(userId, doc, tables);
  return { ok: true, rows: Object.values(summary).reduce((sum, n) => sum + n, 0) };
};
