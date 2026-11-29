import { and, eq, inArray } from 'drizzle-orm';

import { db } from '@/db/client';
import { setLogs, type WorkoutLog } from '@/db/schema';
import { DAY_MS } from '@/lib/date';

import { SUGGESTION_LOOKBACK_DAYS, type SuggestionHistory } from './set-suggestion';
import { exerciseHistoryQuery, groupSessions, muscleIndex } from './stats.repo';
import { priorSharedSets, rateSessions, type RatedSession } from './strength';

/** `a` came before `b`: by start, then by id (equal starts arrive from a sync or an import). */
const earlier = (a: { startedAt: number; logId: string }, b: { startedAt: number; id: string }) =>
  a.startedAt < b.startedAt || (a.startedAt === b.startedAt && a.logId < b.id);

/**
 * One exercise's history, rated, oldest first by start then id: the owner's
 * COMPLETED sessions with a working set of it (a reopened session is in
 * progress, so it is in nobody's history until it is finished again).
 * `before` keeps the sessions ahead of one (a summary read later keeps its
 * records), `since` the ones started from a date. Records, progress and the
 * exercise page read the same rating through here.
 */
export const ratedSessionsOf = (
  userId: string,
  exerciseId: string,
  opts: { before?: Pick<WorkoutLog, 'id' | 'startedAt'>; since?: Date } = {},
): RatedSession[] => {
  const before = opts.before
    ? { startedAt: opts.before.startedAt.getTime(), id: opts.before.id }
    : null;
  const since = opts.since?.getTime() ?? null;
  return rateSessions(groupSessions(exerciseHistoryQuery(userId, exerciseId).all())).filter(
    (s) => (!before || earlier(s, before)) && (since == null || s.startedAt >= since),
  );
};

/**
 * What the set suggestion reads for one exercise of a session started at
 * `before`: the sessions of the lookback, NEWEST first, each with the work
 * done on the same muscles before the exercise began (`prior`), and the
 * newest session ever with its first set for "Last time …" once that is all
 * there is. Two reads: the exercise's history, and the working sets of those
 * sessions' logs (any exercise) for their position.
 */
export const suggestionHistory = (
  userId: string,
  exerciseId: string,
  before: Date,
): SuggestionHistory => {
  const start = before.getTime();
  const all = ratedSessionsOf(userId, exerciseId).filter((s) => s.startedAt < start);
  const newest = all[all.length - 1];
  const recent = all
    .filter((s) => s.startedAt >= start - SUGGESTION_LOOKBACK_DAYS * DAY_MS)
    .reverse();
  const logIds = recent.map((s) => s.logId);
  const position = logIds.length
    ? db
        .select({
          logId: setLogs.workoutLogId,
          exerciseId: setLogs.exerciseId,
          at: setLogs.createdAt,
        })
        .from(setLogs)
        .where(and(inArray(setLogs.workoutLogId, logIds), eq(setLogs.isWarmup, false)))
        .all()
    : [];
  const index = logIds.length ? muscleIndex() : new Map();
  return {
    sessions: recent.map((s) => ({
      ...s,
      prior: priorSharedSets(
        position
          .filter((p) => p.logId === s.logId)
          .map((p) => ({ exerciseId: p.exerciseId, at: p.at.getTime() })),
        exerciseId,
        index,
      ),
    })),
    lastEver: newest?.sets[0] ? { at: newest.finishedAt, set: newest.sets[0] } : null,
  };
};
