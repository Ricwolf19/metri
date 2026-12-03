import { useSyncExternalStore } from 'react';

import { isLocked, subscribeLock } from '@/features/app-lock/lock';

/**
 * Whether the progress photos are locked right now — `LockGate`'s own reading,
 * re-rendering on unlock, relock and a toggle. The timeline draws a check-in's
 * thumbnails only while this is false, exactly when the photo screens would
 * show them; it never unlocks anything itself.
 */
export const usePhotosLocked = (): boolean =>
  useSyncExternalStore(subscribeLock, () => isLocked('photos'));
