import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { makeLiveRunner, type Scheduler } from '@/db/live-runner';

import { STEP_TABLES } from './inbox.repo';
import { refreshInbox, refreshStartTasks } from './refresh';
import { doneSteps, START_STEPS, type StartStep } from './start';
import { handleInboxOpen, readInboxCache } from './store';

/**
 * A write lands as many row changes (a finished session, a check-in's sites):
 * the first change schedules ONE check of the first steps this long after it,
 * and every change in between rides along (`makeLiveRunner`: a throttle, not a
 * debounce — a write still running past it is checked again after).
 */
const STEP_CHECK_DELAY_MS = 1000;

const afterDelay: Scheduler = (callback) => {
  const id = setTimeout(callback, STEP_CHECK_DELAY_MS);
  return () => clearTimeout(id);
};

const STEP_TABLE_NAMES = new Set(Object.values(STEP_TABLES).flat());

/**
 * Whether a write to `table` may check off a step still open for `userId`: a
 * step already done never asks again (a session's every save would otherwise
 * re-read it).
 */
const mayCheckOff = (table: string, userId: string): boolean => {
  if (!STEP_TABLE_NAMES.has(table)) return false;
  const cache = readInboxCache();
  const done = cache?.userId === userId ? doneSteps(cache.tasks) : new Set<StartStep>();
  return START_STEPS.some((step) => !done.has(step) && STEP_TABLES[step].includes(table));
};

/**
 * Keeps the bell's number current while the app is used: on mount and on
 * every return to the foreground — each a no-op once today's notes are worked
 * out (`refreshInbox`), so a day costs one pass, never a pass per render — and
 * works them out afresh whenever the inbox opens (`inboxOpened`), the one
 * moment they are read: a lapse already trained away goes, a weigh-in just
 * logged counts. A first step is checked off as it is done: a write to a table
 * an open step reads re-checks the steps alone (`refreshStartTasks`), a second
 * after the write's first change.
 */
export const useInboxRefresh = (userId: string | undefined): void => {
  useEffect(() => {
    if (!userId) return;
    refreshInbox(userId);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshInbox(userId);
    });
    const release = handleInboxOpen(() => refreshInbox(userId, { force: true }));
    const steps = makeLiveRunner(() => refreshStartTasks(userId), afterDelay);
    const change = addDatabaseChangeListener(({ tableName }) => {
      if (mayCheckOff(tableName, userId)) steps.notify();
    });
    return () => {
      sub.remove();
      release();
      steps.dispose();
      change.remove();
    };
  }, [userId]);
};
