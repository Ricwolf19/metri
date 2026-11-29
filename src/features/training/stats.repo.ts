import { and, asc, desc, eq, gte, inArray, lt } from 'drizzle-orm';

import { db } from '@/db/client';
import {
  exercises,
  setLogs,
  workoutLogs,
  type Equipment,
  type LoadDetail,
  type SetLog,
} from '@/db/schema';

import { localDateKey } from './adherence.repo';
import { mondayOf } from './dates';
import { setVolumeKg } from './load';
import { sessionAdherence, type EffortAdherence, type EffortSet } from './effort-stats';
import type { LoadedSet, MuscleIndex } from './muscle-load';

export type WeekVolume = { weekStart: string; label: string; volume: number };

/** "MM/DD" chart label for a week-start date key. */
const weekLabel = (weekStart: string): string => weekStart.slice(5).replace('-', '/');

const weekStartKey = (d: Date): string => localDateKey(mondayOf(d));

const firstMondayFor = (weeks: number): Date => {
  const d = mondayOf(new Date());
  d.setDate(d.getDate() - (weeks - 1) * 7);
  return d;
};

export type VolumeSet = Pick<SetLog, 'weightKg' | 'reps' | 'load'> & { createdAt: Date };

export const weeklyVolumeQuery = (userId: string, weeks = 8) =>
  db
    .select({
      weightKg: setLogs.weightKg,
      reps: setLogs.reps,
      load: setLogs.load,
      createdAt: setLogs.createdAt,
    })
    .from(setLogs)
    .innerJoin(workoutLogs, eq(workoutLogs.id, setLogs.workoutLogId))
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        eq(setLogs.isWarmup, false),
        gte(setLogs.createdAt, firstMondayFor(weeks)),
      ),
    )
    .orderBy(asc(setLogs.createdAt));

export const bucketVolume = (rows: VolumeSet[], weeks = 8): WeekVolume[] => {
  const firstMonday = firstMondayFor(weeks);
  const buckets = new Map<string, number>();
  for (let i = 0; i < weeks; i++) {
    const d = new Date(firstMonday);
    d.setDate(d.getDate() + i * 7);
    buckets.set(localDateKey(d), 0);
  }
  for (const r of rows) {
    const key = weekStartKey(r.createdAt);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + setVolumeKg(r));
  }
  return [...buckets.entries()].map(([weekStart, volume]) => ({
    weekStart,
    label: weekLabel(weekStart),
    volume: Math.round(volume),
  }));
};

/** One working set as the history reads it: enough to rate it (`rateSets`) and to count its volume. */
type HistorySet = {
  weightKg: number;
  reps: number;
  /** Lets volume count two dumbbells (`setVolumeKg`) and a machine's history be told apart. */
  load: LoadDetail | null;
  setNumber: number;
  createdAt: Date;
  rir: number | null;
  isFailure: boolean;
  rpe: number | null;
  restBeforeSeconds: number | null;
};

export type ExerciseSession = {
  logId: string;
  startedAt: Date;
  completedAt: Date;
  /** Working sets in the order they were logged. */
  sets: HistorySet[];
};

type HistoryRow = HistorySet & {
  logId: string;
  startedAt: Date;
  completedAt: Date | null;
};

/** What every history read selects: the set, its effort and rest, and when its session ran. */
const historyColumns = {
  logId: workoutLogs.id,
  startedAt: workoutLogs.startedAt,
  completedAt: workoutLogs.completedAt,
  weightKg: setLogs.weightKg,
  reps: setLogs.reps,
  load: setLogs.load,
  setNumber: setLogs.setNumber,
  createdAt: setLogs.createdAt,
  rir: setLogs.rir,
  isFailure: setLogs.isFailure,
  rpe: setLogs.rpe,
  restBeforeSeconds: setLogs.restBeforeSeconds,
};

/**
 * Sessions OLDEST first by start, then id — the order records are read in
 * (`records.ts`: equal starts from a sync or an import are told apart by id) —
 * and each session's sets in the order they were logged.
 */
const historyOrder = [
  asc(workoutLogs.startedAt),
  asc(workoutLogs.id),
  asc(setLogs.setNumber),
  asc(setLogs.createdAt),
];

/** One exercise's working sets in the lifter's own COMPLETED sessions: every history read's filter. */
const ownHistoryOf = (userId: string, exerciseId: string) => [
  eq(workoutLogs.userId, userId),
  eq(workoutLogs.status, 'completed'),
  eq(setLogs.exerciseId, exerciseId),
  eq(setLogs.isWarmup, false),
];

/**
 * Live: every completed working set of one exercise, the lifter's own,
 * oldest session first (deps: user + exercise). A reopened session is in
 * progress, so it is in nobody's history until it is finished again.
 * `range` keeps the sessions started from `from` and before `before`, in SQL:
 * a window never reads the years outside it.
 */
export const exerciseHistoryQuery = (
  userId: string,
  exerciseId: string,
  range: { from?: Date; before?: Date } = {},
) =>
  db
    .select(historyColumns)
    .from(setLogs)
    .innerJoin(workoutLogs, eq(workoutLogs.id, setLogs.workoutLogId))
    .where(
      and(
        ...ownHistoryOf(userId, exerciseId),
        range.from && gte(workoutLogs.startedAt, range.from),
        range.before && lt(workoutLogs.startedAt, range.before),
      ),
    )
    .orderBy(...historyOrder);

/**
 * The first working set of the exercise's newest completed session started
 * before `before` — newest by start, then id, `historyOrder` read backwards —
 * as one row (none without one), however long the history.
 */
export const newestSessionSetQuery = (userId: string, exerciseId: string, before: Date) =>
  db
    .select(historyColumns)
    .from(setLogs)
    .innerJoin(workoutLogs, eq(workoutLogs.id, setLogs.workoutLogId))
    .where(and(...ownHistoryOf(userId, exerciseId), lt(workoutLogs.startedAt, before)))
    .orderBy(
      desc(workoutLogs.startedAt),
      desc(workoutLogs.id),
      asc(setLogs.setNumber),
      asc(setLogs.createdAt),
    )
    .limit(1);

/** Rows of one exercise (already ordered by session, then set) folded into sessions. */
export const groupSessions = (rows: readonly HistoryRow[]): ExerciseSession[] => {
  const sessions: ExerciseSession[] = [];
  for (const r of rows) {
    const { logId, startedAt, completedAt, ...set } = r;
    const last = sessions[sessions.length - 1];
    if (last?.logId === logId) last.sets.push(set);
    else sessions.push({ logId, startedAt, completedAt: completedAt ?? startedAt, sets: [set] });
  }
  return sessions;
};

/** Live: every completed working set since `since`, across exercises, with the
 * exercise's stored name and equipment riding along so the section needs no second read. */
export const exerciseSetsSinceQuery = (userId: string, since: Date) =>
  db
    .select({
      ...historyColumns,
      exerciseId: setLogs.exerciseId,
      exerciseName: exercises.name,
      equipment: exercises.equipment,
    })
    .from(setLogs)
    .innerJoin(workoutLogs, eq(workoutLogs.id, setLogs.workoutLogId))
    .innerJoin(exercises, eq(exercises.id, setLogs.exerciseId))
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        eq(setLogs.isWarmup, false),
        gte(workoutLogs.completedAt, since),
      ),
    )
    .orderBy(...historyOrder);

type ExerciseRow = HistoryRow & {
  exerciseId: string;
  exerciseName: string;
  equipment: Equipment | null;
};

/** The rows of `exerciseSetsSinceQuery` as sessions per exercise, plus each exercise's stored name and kit. */
export const groupByExercise = (
  rows: readonly ExerciseRow[],
): {
  sessions: Map<string, ExerciseSession[]>;
  names: Map<string, string>;
  equipment: Map<string, Equipment | null>;
} => {
  const byExercise = new Map<string, HistoryRow[]>();
  const names = new Map<string, string>();
  const equipment = new Map<string, Equipment | null>();
  for (const { exerciseId, exerciseName, equipment: kit, ...row } of rows) {
    const list = byExercise.get(exerciseId) ?? [];
    list.push(row);
    byExercise.set(exerciseId, list);
    names.set(exerciseId, exerciseName);
    equipment.set(exerciseId, kit);
  }
  return {
    sessions: new Map([...byExercise.entries()].map(([id, list]) => [id, groupSessions(list)])),
    names,
    equipment,
  };
};

export type LoggedExercise = { exerciseId: string; name: string; sessions: number };

/** Exercises with logged working sets, most recently trained first. */
export const loggedExercises = (userId: string): LoggedExercise[] => {
  const rows = db
    .select({
      exerciseId: setLogs.exerciseId,
      name: exercises.name,
      logId: setLogs.workoutLogId,
      completedAt: workoutLogs.completedAt,
    })
    .from(setLogs)
    .innerJoin(workoutLogs, eq(workoutLogs.id, setLogs.workoutLogId))
    .innerJoin(exercises, eq(exercises.id, setLogs.exerciseId))
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        eq(setLogs.isWarmup, false),
      ),
    )
    .all();

  const byExercise = new Map<string, { name: string; logs: Set<string>; last: number }>();
  for (const r of rows) {
    const entry = byExercise.get(r.exerciseId) ?? {
      name: r.name,
      logs: new Set<string>(),
      last: 0,
    };
    entry.logs.add(r.logId);
    entry.last = Math.max(entry.last, r.completedAt?.getTime() ?? 0);
    byExercise.set(r.exerciseId, entry);
  }
  return [...byExercise.entries()]
    .sort(([, a], [, b]) => b.last - a.last)
    .map(([exerciseId, e]) => ({ exerciseId, name: e.name, sessions: e.logs.size }));
};

/* ── Body-map + trend inputs ─────────────────────────────────────────────── */

/** exerciseId → muscle attribution, for {@link muscleLoadFor}. Small table, so
 * it is read whole rather than joined per set. */
export const muscleIndex = (): MuscleIndex =>
  new Map(
    db
      .select({
        id: exercises.id,
        primary: exercises.primaryMuscles,
        secondary: exercises.secondaryMuscles,
        category: exercises.category,
        equipment: exercises.equipment,
      })
      .from(exercises)
      .all()
      .map(({ id, ...muscles }) => [id, muscles]),
  );

/** Completed working sets since `since`, shaped for the pure muscle models. */
export const loadedSets = (userId: string, since: Date): LoadedSet[] =>
  db
    .select({
      exerciseId: setLogs.exerciseId,
      reps: setLogs.reps,
      weightKg: setLogs.weightKg,
      rir: setLogs.rir,
      isFailure: setLogs.isFailure,
      rpe: setLogs.rpe,
      createdAt: setLogs.createdAt,
    })
    .from(setLogs)
    .innerJoin(workoutLogs, eq(workoutLogs.id, setLogs.workoutLogId))
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        eq(setLogs.isWarmup, false),
        gte(setLogs.createdAt, since),
      ),
    )
    .all()
    .map((r) => ({
      exerciseId: r.exerciseId,
      reps: r.reps,
      weightKg: r.weightKg,
      rir: r.rir,
      isFailure: r.isFailure,
      rpe: r.rpe,
      at: r.createdAt.getTime(),
    }));

export type WorkoutCounts = { total: number; thisMonth: number };

export const workoutCounts = (userId: string): WorkoutCounts => {
  const rows = db
    .select({ completedAt: workoutLogs.completedAt })
    .from(workoutLogs)
    .where(and(eq(workoutLogs.userId, userId), eq(workoutLogs.status, 'completed')))
    .all();
  const month = localDateKey().slice(0, 7);
  return {
    total: rows.length,
    thisMonth: rows.filter((r) => r.completedAt && localDateKey(r.completedAt).startsWith(month))
      .length,
  };
};

export type MonthCount = { month: string; label: string; count: number };

/** Completed sessions per calendar month, oldest → newest, zero-filled. */
export const monthlyWorkouts = (userId: string, months = 6): MonthCount[] => {
  const rows = db
    .select({ completedAt: workoutLogs.completedAt })
    .from(workoutLogs)
    .where(and(eq(workoutLogs.userId, userId), eq(workoutLogs.status, 'completed')))
    .all();

  const buckets = new Map<string, number>();
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.set(localDateKey(d).slice(0, 7), 0);
  }
  for (const r of rows) {
    if (!r.completedAt) continue;
    const key = localDateKey(r.completedAt).slice(0, 7);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([month, count]) => ({
    month,
    label: month.slice(5),
    count,
  }));
};

export type RecentWorkout = {
  id: string;
  completedAt: Date | null;
  durationSeconds: number | null;
  volumeKg: number;
  setCount: number;
};

/** Newest completed sessions with their working volume, for the activity list. */
export const recentWorkouts = (userId: string, limit = 5): RecentWorkout[] => {
  const logs = db
    .select({
      id: workoutLogs.id,
      completedAt: workoutLogs.completedAt,
      durationSeconds: workoutLogs.durationSeconds,
    })
    .from(workoutLogs)
    .where(and(eq(workoutLogs.userId, userId), eq(workoutLogs.status, 'completed')))
    .orderBy(desc(workoutLogs.completedAt))
    .limit(limit)
    .all();
  if (!logs.length) return [];

  const sets = db
    .select({
      workoutLogId: setLogs.workoutLogId,
      weightKg: setLogs.weightKg,
      reps: setLogs.reps,
      load: setLogs.load,
    })
    .from(setLogs)
    .where(
      and(
        inArray(
          setLogs.workoutLogId,
          logs.map((l) => l.id),
        ),
        eq(setLogs.isWarmup, false),
      ),
    )
    .all();

  return logs.map((log) => {
    const own = sets.filter((s) => s.workoutLogId === log.id);
    return {
      ...log,
      setCount: own.length,
      volumeKg: Math.round(own.reduce((sum, s) => sum + setVolumeKg(s), 0)),
    };
  });
};

/** exerciseId → display name, for the muscle drilldown. */
export const exerciseNames = (): ReadonlyMap<string, string> =>
  new Map(
    db
      .select({ id: exercises.id, name: exercises.name })
      .from(exercises)
      .all()
      .map((e) => [e.id, e.name]),
  );

/**
 * Planned-vs-actual intensity across recent sessions, summed. Each session is
 * scored against ITS OWN snapshot, so a later program edit never rewrites
 * history.
 */
export const effortSummary = (userId: string, since: Date): EffortAdherence => {
  const logs = db
    .select({ id: workoutLogs.id, plannedSnapshot: workoutLogs.plannedSnapshot })
    .from(workoutLogs)
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        gte(workoutLogs.startedAt, since),
      ),
    )
    .all();

  const total: EffortAdherence = { on_target: 0, easy: 0, hard: 0, unknown: 0, total: 0 };
  if (!logs.length) return total;

  const sets = db
    .select({
      workoutLogId: setLogs.workoutLogId,
      exerciseId: setLogs.exerciseId,
      rir: setLogs.rir,
      isFailure: setLogs.isFailure,
    })
    .from(setLogs)
    .where(
      and(
        inArray(
          setLogs.workoutLogId,
          logs.map((l) => l.id),
        ),
        eq(setLogs.isWarmup, false),
      ),
    )
    .orderBy(asc(setLogs.setNumber))
    .all();

  for (const log of logs) {
    const own = sets.filter((s) => s.workoutLogId === log.id);
    const result = sessionAdherence(log.plannedSnapshot, own);
    for (const key of ['on_target', 'easy', 'hard', 'unknown', 'total'] as const) {
      total[key] += result[key];
    }
  }
  return total;
};

/** Working sets in the window, for hard-set and average-RIR tiles. */
export const effortSets = (userId: string, since: Date): EffortSet[] =>
  db
    .select({
      exerciseId: setLogs.exerciseId,
      rir: setLogs.rir,
      isFailure: setLogs.isFailure,
    })
    .from(setLogs)
    .innerJoin(workoutLogs, eq(workoutLogs.id, setLogs.workoutLogId))
    .where(
      and(
        eq(workoutLogs.userId, userId),
        eq(workoutLogs.status, 'completed'),
        eq(setLogs.isWarmup, false),
        gte(setLogs.createdAt, since),
      ),
    )
    .all();
