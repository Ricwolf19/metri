import { useSyncExternalStore } from 'react';

import { parseJson, parseJsonArray } from '@/lib/safe-json';
import { SettingKeys, storage } from '@/lib/storage';

import {
  keepIds,
  parseCache,
  serializeCache,
  unreadCount,
  withFirstDates,
  withIds,
  withoutIds,
  type InboxCache,
} from './state';
import { startTaskId, type StartTask } from './start';
import type { InboxMessage } from './types';
import { seedSeenNews, WHATS_NEW } from './whats-new';

/**
 * The inbox on the device (MMKV, small and device-only: never synced or
 * exported — a reading aid, like the guides' read marks): the notes and first
 * steps worked out today and the marks the lifter left on them (a note's id or
 * a step's, `startTaskId`, in the same lists). One snapshot for every bell,
 * re-read only after a write.
 */

type Snapshot = {
  cache: InboxCache | null;
  read: ReadonlySet<string>;
  dismissed: ReadonlySet<string>;
  /** What's new seen: until the lifter marks any, the seed (`seedSeenNews`). */
  seen: ReadonlySet<string>;
};

let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

/** A stored id list; anything else in it is dropped. */
const readIds = (key: string): string[] =>
  parseJsonArray<unknown>(storage.getString(key), []).filter(
    (id): id is string => typeof id === 'string',
  );

const writeIds = (key: string, ids: readonly string[]) => storage.set(key, JSON.stringify(ids));

const seenIds = (): string[] =>
  storage.contains(SettingKeys.inboxNewsSeen) ? readIds(SettingKeys.inboxNewsSeen) : seedSeenNews();

const load = (): Snapshot => {
  snapshot ??= {
    cache: parseCache(parseJson<unknown>(storage.getString(SettingKeys.inboxMessages), null)),
    read: new Set(readIds(SettingKeys.inboxRead)),
    dismissed: new Set(readIds(SettingKeys.inboxDismissed)),
    seen: new Set(seenIds()),
  };
  return snapshot;
};

const changed = () => {
  snapshot = null;
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Appends `ids` to the list under `key`; nothing is written when all are there. */
const mark = (key: string, stored: readonly string[], ids: readonly string[]) => {
  const next = withIds(stored, ids);
  if (next.length === stored.length && storage.contains(key)) return;
  writeIds(key, next);
  changed();
};

/** Takes `ids` off the list under `key`; nothing is written when none is there. */
const unmark = (key: string, ids: readonly string[]) => {
  const stored = readIds(key);
  const next = withoutIds(stored, ids);
  if (next.length === stored.length) return;
  writeIds(key, next);
  changed();
};

const writeCache = (cache: InboxCache) => {
  storage.set(SettingKeys.inboxMessages, serializeCache(cache));
  changed();
};

/** The notes worked out last, whoever they were for. */
export const readInboxCache = (): InboxCache | null => load().cache;

/**
 * Keeps today's notes and first steps for `userId`: a note already listed
 * keeps its first day, and the read and dismissed marks drop what neither a
 * note nor a step needs any more.
 */
export const saveInbox = (
  userId: string,
  day: string,
  computed: readonly InboxMessage[],
  tasks: readonly StartTask[] = [],
) => {
  const previous = load().cache;
  const messages = withFirstDates(previous?.userId === userId ? previous.messages : [], computed);
  storage.set(
    SettingKeys.inboxMessages,
    serializeCache({ userId, day, messages, tasks: [...tasks] }),
  );
  const live = new Set([
    ...messages.map((m) => m.id),
    ...tasks.map((task) => startTaskId(task.step)),
  ]);
  for (const key of [SettingKeys.inboxRead, SettingKeys.inboxDismissed]) {
    const ids = readIds(key);
    const kept = keepIds(ids, live);
    if (kept.length !== ids.length) writeIds(key, kept);
  }
  changed();
};

/**
 * The first steps of `userId` as the data shows them now, between two full
 * refreshes (a first food logged checks its step off at once). Nothing is
 * written when nothing changed, or when the cache is someone else's: the next
 * full refresh is theirs.
 */
export const saveStartTasks = (userId: string, tasks: readonly StartTask[]) => {
  const cache = load().cache;
  if (!cache || cache.userId !== userId) return;
  const same =
    cache.tasks.length === tasks.length &&
    cache.tasks.every((task, i) => task.step === tasks[i].step && task.done === tasks[i].done);
  if (same) return;
  writeCache({ ...cache, tasks: [...tasks] });
};

/** Marks notes or first steps read (by id: a note's, or `startTaskId`). */
export const markMessagesRead = (ids: readonly string[]) =>
  mark(SettingKeys.inboxRead, readIds(SettingKeys.inboxRead), ids);

/** Takes a read mark back: the note or step is unread again. */
export const markMessageUnread = (id: string) => unmark(SettingKeys.inboxRead, [id]);

export const dismissMessage = (id: string) =>
  mark(SettingKeys.inboxDismissed, readIds(SettingKeys.inboxDismissed), [id]);

/** Brings a dismissed note or step back to the list, its read mark as it was. */
export const restoreMessage = (id: string) => unmark(SettingKeys.inboxDismissed, [id]);

export const markNewsSeen = (ids: readonly string[]) =>
  mark(SettingKeys.inboxNewsSeen, seenIds(), ids);

/**
 * What runs as the inbox opens: the tabs layout's forced refresh
 * (`useInboxRefresh`), which owns the reads. The bell only says it opened, so a
 * header never reaches into SQLite itself.
 */
let onOpen: (() => void) | null = null;

/** Registers the work an opening triggers; the returned call unregisters it. */
export const handleInboxOpen = (handler: () => void): (() => void) => {
  onOpen = handler;
  return () => {
    if (onOpen === handler) onOpen = null;
  };
};

/** The inbox is opening: its notes are worked out fresh, if anything is registered to. */
export const inboxOpened = () => onOpen?.();

const EMPTY: readonly InboxMessage[] = [];
const NO_TASKS: readonly StartTask[] = [];

/** The inbox of `userId`, re-rendering on every mark and every refresh. */
export const useInboxState = (userId: string) => {
  const s = useSyncExternalStore(subscribe, load, load);
  const mine = userId && s.cache?.userId === userId ? s.cache : null;
  return {
    messages: mine?.messages ?? EMPTY,
    tasks: mine?.tasks ?? NO_TASKS,
    read: s.read,
    dismissed: s.dismissed,
    seen: s.seen,
  };
};

/** The bell's number for `userId`. */
export const useUnreadCount = (userId: string): number => {
  const state = useInboxState(userId);
  return unreadCount({ ...state, news: WHATS_NEW });
};
