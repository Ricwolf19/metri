import { useSyncExternalStore } from 'react';

import { parseJsonArray } from '@/lib/safe-json';
import { SettingKeys, storage } from '@/lib/storage';

/**
 * The guides read to their end on this phone: the "read" mark on the index
 * and the topic browser. Device-only (MMKV), never synced or exported — a
 * reading aid, not data. A guide counts as read once its last section has been
 * on screen, never on opening it.
 */

let cache: ReadonlySet<string> | null = null;
const listeners = new Set<() => void>();

const load = (): ReadonlySet<string> => {
  if (!cache) {
    const stored = parseJsonArray<unknown>(storage.getString(SettingKeys.docsRead), []);
    cache = new Set(stored.filter((id): id is string => typeof id === 'string'));
  }
  return cache;
};

/** Marks a guide read; a guide already marked writes nothing. */
export const markDocRead = (id: string) => {
  const current = load();
  if (current.has(id)) return;
  cache = new Set([...current, id]);
  storage.set(SettingKeys.docsRead, JSON.stringify([...cache]));
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The read guides, re-rendering when one is marked (the set changes identity only then). */
export const useReadDocs = (): ReadonlySet<string> => useSyncExternalStore(subscribe, load, load);
