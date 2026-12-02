import { parseJsonArray } from '@/lib/safe-json';
import { storage } from '@/lib/storage';

import { pushRecent } from './search';

/** The spotlight's last picks (`hitKey`s, newest first): device-only, never synced or exported. */
const KEY = 'spotlight.recent';

export const readRecentPicks = (): string[] =>
  parseJsonArray<unknown>(storage.getString(KEY), []).filter(
    (k): k is string => typeof k === 'string',
  );

export const rememberPick = (key: string): void => {
  storage.set(KEY, JSON.stringify(pushRecent(readRecentPicks(), key)));
};
