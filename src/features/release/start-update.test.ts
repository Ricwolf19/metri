import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ openExternal: vi.fn(), applyOtaUpdate: vi.fn() }));
vi.mock('@/lib/open-external', () => ({ openExternal: mocks.openExternal }));
vi.mock('./ota', () => ({ applyOtaUpdate: mocks.applyOtaUpdate }));
vi.mock('@/features/beta/links', () => ({
  downloadPageUrl: (locale: string) => `https://metri.test/${locale}/download`,
}));

const { startUpdate } = await import('./start-update');

type Update = Parameters<typeof startUpdate>[0];
const update = (kind: Update['kind']) =>
  ({
    kind,
    release: {
      apkUrl: 'https://github.com/Ricwolf19/metri-mobile/releases/download/metri-v1.0.0/x.apk',
    },
  }) as unknown as Update;

describe('startUpdate', () => {
  beforeEach(() => {
    mocks.openExternal.mockClear();
    mocks.applyOtaUpdate.mockClear();
  });

  // In-app links open the website's download page, never an asset URL: an OTA release
  // names an older tag's APK, and the card used to hand that asset straight to the browser.
  it('opens the download page in the app language for a new APK, never the asset', () => {
    startUpdate(update('apk'), 'es');
    expect(mocks.openExternal).toHaveBeenCalledWith('https://metri.test/es/download');
    expect(mocks.openExternal).not.toHaveBeenCalledWith(
      expect.stringContaining('/releases/download/'),
    );
  });

  it('restarts into a staged update for an OTA', () => {
    startUpdate(update('ota'), 'en');
    expect(mocks.applyOtaUpdate).toHaveBeenCalled();
    expect(mocks.openExternal).not.toHaveBeenCalled();
  });
});
