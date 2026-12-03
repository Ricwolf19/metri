import { describe, expect, it } from 'vitest';

import { en } from '@/i18n/en';

import type { SyncState } from './status';
import { SYNC_LEGEND, SYNC_STATE_KEY, syncLineTone } from './sync-signal';

const STATES: SyncState[] = ['off', 'synced', 'syncing', 'offline', 'error', 'paused'];

describe('the sync line', () => {
  // Owner's call, 2026-12-02: useful, not annoying. Only a cycle under way and a
  // failure draw; every calm state leaves the tab bar's edge as it is.
  it('sweeps while syncing, stays red after a failure, and draws nothing otherwise', () => {
    expect(STATES.map((s) => [s, syncLineTone(s)])).toEqual([
      ['off', null],
      ['synced', null],
      ['syncing', 'sweep'],
      ['offline', null],
      ['error', 'error'],
      ['paused', null],
    ]);
  });

  // Never colour alone: Account & sync in the menu says every state in words, off included.
  it('names every state in words', () => {
    for (const s of STATES) expect(en[SYNC_STATE_KEY[s]]).toBeTruthy();
  });

  it('explains both tones and the quiet line', () => {
    expect(SYNC_LEGEND.map((l) => l.tone)).toEqual(['sweep', 'error', null]);
  });
});
