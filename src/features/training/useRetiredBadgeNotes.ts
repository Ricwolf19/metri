import { useEffect } from 'react';

import { captureError } from '@/lib/telemetry';

import { noteRetiredBadges } from './exercise-notes.repo';

/** The retired exercise badges join the lifter's notes (`noteRetiredBadges`): once, on mount. */
export const useRetiredBadgeNotes = (userId: string | undefined): void => {
  useEffect(() => {
    if (!userId) return;
    try {
      noteRetiredBadges(userId);
    } catch (e) {
      captureError(e);
    }
  }, [userId]);
};
