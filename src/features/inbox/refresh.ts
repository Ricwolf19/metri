import { localDateKey } from '@/features/training/dates';
import { captureError } from '@/lib/telemetry';

import { inboxInputs, startedSteps } from './inbox.repo';
import { inboxMessages } from './rules';
import { startTasks } from './start';
import { isRefreshDue } from './state';
import { readInboxCache, saveInbox, saveStartTasks } from './store';

/**
 * Works the inbox's notes and first steps out again for `userId`: at most once a day, unless
 * `force` (the lifter opening the inbox — the one moment they read it, so it
 * must be current: a note about a lapse goes as soon as a session is
 * finished). A failed read keeps the notes already there.
 */
export const refreshInbox = (
  userId: string,
  { force = false, today = localDateKey() }: { force?: boolean; today?: string } = {},
): void => {
  // An empty id reads back nothing, and saving that answer would wipe the notes.
  if (!userId) return;
  if (!force && !isRefreshDue(readInboxCache(), userId, today)) return;
  try {
    saveInbox(
      userId,
      today,
      inboxMessages(inboxInputs(userId, today)),
      startTasks(startedSteps(userId)),
    );
  } catch (e) {
    captureError(e);
  }
};

/**
 * Checks the first steps of `userId` against the data again, alone: a few
 * `LIMIT 1` reads, run when a table a step reads is written, so a step done
 * anywhere in the app leaves the bell's number at once rather than tomorrow.
 * The notes wait for their own refresh.
 */
export const refreshStartTasks = (userId: string): void => {
  if (!userId) return;
  try {
    saveStartTasks(userId, startTasks(startedSteps(userId)));
  } catch (e) {
    captureError(e);
  }
};
