import { START_STEPS, unreadTasks, type StartStep, type StartTask } from './start';
import { RULES, type InboxMessage, type InboxRule } from './types';

/**
 * The inbox's bookkeeping, pure: which notes show and in what order, what is
 * unread, how the read marks stay small, and when the notes are due again.
 * `store.ts` keeps it in MMKV.
 */

/**
 * The computed notes and first steps as cached: whose they are and the day
 * they were worked out.
 */
export type InboxCache = {
  userId: string;
  day: string;
  messages: InboxMessage[];
  tasks: StartTask[];
};

/**
 * Bump when a note's shape changes: a cache an older build wrote is then
 * dropped and worked out again, never read as the new shape. 2: the first
 * steps (`tasks`).
 */
export const CACHE_VERSION = 2;

/**
 * Read and dismissed marks kept for notes no longer computed. A note that
 * returns within its week keeps its mark; a week-old id is never computed
 * again, so the oldest go first.
 */
const KEPT_STALE_IDS = 100;

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

const isMessage = (value: unknown): value is InboxMessage => {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === 'string' &&
    typeof m.date === 'string' &&
    DAY_KEY.test(m.date) &&
    // A list lookup, never `m.rule in RULE_META`: a stored 'constructor' would find one.
    RULES.includes(m.rule as InboxRule)
  );
};

const isTask = (value: unknown): value is StartTask => {
  if (!value || typeof value !== 'object') return false;
  const t = value as Record<string, unknown>;
  return START_STEPS.includes(t.step as StartStep) && typeof t.done === 'boolean';
};

/** A stored cache, or null when it is missing, another version's or unreadable. */
export const parseCache = (stored: unknown): InboxCache | null => {
  if (!stored || typeof stored !== 'object') return null;
  const c = stored as Record<string, unknown>;
  if (c.v !== CACHE_VERSION || typeof c.userId !== 'string' || typeof c.day !== 'string') {
    return null;
  }
  if (!Array.isArray(c.messages)) return null;
  return {
    userId: c.userId,
    day: c.day,
    messages: c.messages.filter(isMessage),
    tasks: Array.isArray(c.tasks) ? c.tasks.filter(isTask) : [],
  };
};

/** The cache as stored. */
export const serializeCache = (cache: InboxCache): string =>
  JSON.stringify({ v: CACHE_VERSION, ...cache });

/** Whether the notes are due again: once a day per lifter (`refreshInbox`). */
export const isRefreshDue = (cache: InboxCache | null, userId: string, today: string): boolean =>
  !cache || cache.userId !== userId || cache.day !== today;

/** `next`, each note keeping the day it FIRST appeared, so a note never climbs back to the top. */
export const withFirstDates = (
  previous: readonly InboxMessage[],
  next: readonly InboxMessage[],
): InboxMessage[] => {
  const first = new Map(previous.map((m) => [m.id, m.date]));
  return next.map((m) => {
    const date = first.get(m.id);
    return date && date < m.date ? { ...m, date } : m;
  });
};

/** The notes to list: not dismissed, newest first, a day's notes in `RULES` order. */
export const inboxList = (
  messages: readonly InboxMessage[],
  dismissed: ReadonlySet<string>,
): InboxMessage[] =>
  messages
    .filter((m) => !dismissed.has(m.id))
    .sort((a, b) => b.date.localeCompare(a.date) || RULES.indexOf(a.rule) - RULES.indexOf(b.rule));

/** The dismissed notes still worked out, in the list's order: what "Show dismissed" lists. */
export const dismissedMessages = (
  messages: readonly InboxMessage[],
  dismissed: ReadonlySet<string>,
): InboxMessage[] =>
  inboxList(
    messages.filter((m) => dismissed.has(m.id)),
    new Set(),
  );

/** The listed notes not read yet. */
export const unreadMessages = (
  messages: readonly InboxMessage[],
  read: ReadonlySet<string>,
  dismissed: ReadonlySet<string>,
): InboxMessage[] => messages.filter((m) => !read.has(m.id) && !dismissed.has(m.id));

/**
 * The bell's number: unread notes, first steps neither done nor read, and
 * what's new not seen yet.
 */
export const unreadCount = (input: {
  messages: readonly InboxMessage[];
  tasks: readonly StartTask[];
  read: ReadonlySet<string>;
  dismissed: ReadonlySet<string>;
  news: readonly { id: string }[];
  seen: ReadonlySet<string>;
}): number =>
  unreadMessages(input.messages, input.read, input.dismissed).length +
  unreadTasks(input.tasks, input.read, input.dismissed).length +
  input.news.filter((n) => !input.seen.has(n.id)).length;

/**
 * `ids` (oldest first) with every id still `live` and, of the rest, only the
 * newest `KEPT_STALE_IDS`: the marks can never grow without end, and a note
 * still computed never loses its own.
 */
export const keepIds = (
  ids: readonly string[],
  live: ReadonlySet<string>,
  cap = KEPT_STALE_IDS,
): string[] => {
  const stale = ids.filter((id) => !live.has(id));
  const kept = new Set(cap > 0 ? stale.slice(-cap) : []);
  return ids.filter((id) => live.has(id) || kept.has(id));
};

/** `ids` with `added` appended, each once (a mark already there keeps its place). */
export const withIds = (ids: readonly string[], added: readonly string[]): string[] => {
  const have = new Set(ids);
  const out = [...ids];
  for (const id of added) {
    if (have.has(id)) continue;
    have.add(id);
    out.push(id);
  }
  return out;
};

/** `ids` without `removed`: a mark taken back (read → unread, dismissed → restored). */
export const withoutIds = (ids: readonly string[], removed: readonly string[]): string[] => {
  const gone = new Set(removed);
  return ids.filter((id) => !gone.has(id));
};
