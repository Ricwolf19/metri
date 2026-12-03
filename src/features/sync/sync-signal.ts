import type { TranslationKey } from '@/i18n';

import type { SyncState } from './status';

/**
 * What the docked tab bar's top edge draws for a sync state (`SyncLine`): a
 * sweep while a cycle runs, a still red line after one failed, and nothing
 * otherwise — backed up, offline with changes queued, paused for maintenance or
 * off are calm states, and a line that never went away would be noise. The
 * state in words is under the menu's Account & sync entry (`SYNC_STATE_KEY`),
 * so the line is never the only way to tell.
 */
export type SyncLineTone = 'sweep' | 'error';

export const syncLineTone = (state: SyncState): SyncLineTone | null =>
  state === 'syncing' ? 'sweep' : state === 'error' ? 'error' : null;

/**
 * The state in words, under the menu's Account & sync entry and its sheet's
 * Sync row ("paused for maintenance").
 */
export const SYNC_STATE_KEY: Record<SyncState, TranslationKey> = {
  off: 'sync.state.off',
  synced: 'sync.state.synced',
  syncing: 'sync.state.syncing',
  offline: 'sync.state.offline',
  error: 'sync.state.error',
  paused: 'sync.state.paused',
};

/**
 * The line's legend, for the sync panel and the quick answers: its two tones, then
 * what no line means. Not shown while sync is paused: those surfaces explain the
 * pause in words instead.
 */
export const SYNC_LEGEND: { tone: SyncLineTone | null; key: TranslationKey }[] = [
  { tone: 'sweep', key: 'sync.legendSyncing' },
  { tone: 'error', key: 'sync.legendError' },
  { tone: null, key: 'sync.legendQuiet' },
];
