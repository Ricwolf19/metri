import { localDateKey } from '@/features/training/dates';
import { captureError } from '@/lib/telemetry';

import { inboxInputs } from './inbox.repo';
import { inboxMessages } from './rules';
import { isRefreshDue } from './state';
import { readInboxCache, saveInbox } from './store';

/**
 * Works the inbox's notes out again for `userId`: at most once a day, unless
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
    saveInbox(userId, today, inboxMessages(inboxInputs(userId, today)));
  } catch (e) {
    captureError(e);
  }
};
