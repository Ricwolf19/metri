import { useEffect } from 'react';
import { AppState } from 'react-native';

import { refreshInbox } from './refresh';
import { handleInboxOpen } from './store';

/**
 * Keeps the bell's number current while the app is used: on mount and on
 * every return to the foreground — each a no-op once today's notes are worked
 * out (`refreshInbox`), so a day costs one pass, never a pass per render — and
 * works them out afresh whenever the inbox opens (`inboxOpened`), the one
 * moment they are read: a lapse already trained away goes, a weigh-in just
 * logged counts.
 */
export const useInboxRefresh = (userId: string | undefined): void => {
  useEffect(() => {
    if (!userId) return;
    refreshInbox(userId);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshInbox(userId);
    });
    const release = handleInboxOpen(() => refreshInbox(userId, { force: true }));
    return () => {
      sub.remove();
      release();
    };
  }, [userId]);
};
