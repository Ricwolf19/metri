import { describe, expect, it } from 'vitest';

import { updatePrompt, type UpdatePromptInput } from './update-prompt';

// Home in front, nothing open, nothing offered yet: every case moves one input.
const calm: UpdatePromptInput = {
  inFront: true,
  sessionOpen: false,
  modalOpen: false,
  pendingUpdateId: null,
  apkVersion: null,
  promptedUpdateId: null,
  promptedApkVersion: null,
};

describe('updatePrompt — the OTA popup', () => {
  it('offers a downloaded update waiting for a restart', () => {
    expect(updatePrompt({ ...calm, pendingUpdateId: 'u-2' })).toEqual({
      kind: 'ota',
      updateId: 'u-2',
    });
  });

  it('offers nothing while nothing is downloaded', () => {
    expect(updatePrompt(calm)).toBeNull();
  });

  it('offers each update once', () => {
    expect(updatePrompt({ ...calm, pendingUpdateId: 'u-2', promptedUpdateId: 'u-2' })).toBeNull();
  });

  it('offers a newer download after an earlier one was offered', () => {
    expect(updatePrompt({ ...calm, pendingUpdateId: 'u-3', promptedUpdateId: 'u-2' })).toEqual({
      kind: 'ota',
      updateId: 'u-3',
    });
  });
});

describe('updatePrompt — the new-APK popup', () => {
  it('offers a release that needs a new install', () => {
    expect(updatePrompt({ ...calm, apkVersion: '1.31.0' })).toEqual({
      kind: 'apk',
      version: '1.31.0',
    });
  });

  it('offers each version once', () => {
    expect(
      updatePrompt({ ...calm, apkVersion: '1.31.0', promptedApkVersion: '1.31.0' }),
    ).toBeNull();
  });

  it('offers a version newer than the last one offered', () => {
    expect(updatePrompt({ ...calm, apkVersion: '1.32.0', promptedApkVersion: '1.31.0' })).toEqual({
      kind: 'apk',
      version: '1.32.0',
    });
  });

  it('stays quiet when the server rolls back below the last version offered', () => {
    expect(
      updatePrompt({ ...calm, apkVersion: '1.30.0', promptedApkVersion: '1.31.0' }),
    ).toBeNull();
  });

  it('lets the restart go first when both are waiting', () => {
    const both = { ...calm, pendingUpdateId: 'u-2', apkVersion: '1.31.0' };
    expect(updatePrompt(both)?.kind).toBe('ota');
    // The download page comes at the next arrival, once the restart was offered.
    expect(updatePrompt({ ...both, promptedUpdateId: 'u-2' })?.kind).toBe('apk');
  });
});

describe('updatePrompt — never an interruption', () => {
  const waiting = { ...calm, pendingUpdateId: 'u-2', apkVersion: '1.31.0' };

  it('waits while a workout is open', () => {
    expect(updatePrompt({ ...waiting, sessionOpen: true })).toBeNull();
  });

  it('waits while another modal is up', () => {
    expect(updatePrompt({ ...waiting, modalOpen: true })).toBeNull();
  });

  it('waits while Home is not in front (another tab, a nested screen, the background)', () => {
    expect(updatePrompt({ ...waiting, inFront: false })).toBeNull();
  });

  it('offers it at the next calm arrival, since a blocked moment records nothing', () => {
    expect(updatePrompt({ ...waiting, sessionOpen: true })).toBeNull();
    expect(updatePrompt(waiting)).toEqual({ kind: 'ota', updateId: 'u-2' });
  });
});
