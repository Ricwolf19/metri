import { beforeEach, describe, expect, it, vi } from 'vitest';

// The picker and the file system are the native side; the hooks beside them stay out.
const mocks = vi.hoisted(() => ({
  pick: vi.fn<() => Promise<{ canceled: boolean; assets?: { uri: string }[] }>>(),
  read: vi.fn(async (_uri: string) => 'text'),
  write: vi.fn(async (_uri: string, _text: string) => {}),
}));
vi.mock('expo-document-picker', () => ({ getDocumentAsync: mocks.pick }));
vi.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  readAsStringAsync: mocks.read,
  writeAsStringAsync: mocks.write,
}));
vi.mock('@/components/ui', () => ({ useToast: vi.fn() }));
vi.mock('@/i18n', () => ({ useT: vi.fn() }));
vi.mock('./share-file', () => ({ shareFile: vi.fn(), shareFailed: vi.fn() }));
vi.mock('./telemetry', () => ({ captureError: vi.fn() }));

const { pickFileText, writeCacheFile } = await import('./file-transfer');

describe('pickFileText', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads the picked file, and nothing when the lifter backs out', async () => {
    mocks.pick.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///c/a.json' }] });
    expect(await pickFileText('application/json')).toBe('text');
    expect(mocks.read).toHaveBeenCalledWith('file:///c/a.json');

    mocks.pick.mockResolvedValueOnce({ canceled: true });
    expect(await pickFileText('application/json')).toBeNull();
  });

  // The native module rejects a second pick while one is pending: the card read that as a
  // broken file, toasting an error and reporting it.
  it('opens one picker for a double tap, and the next tap opens it again', async () => {
    let close: (res: { canceled: boolean }) => void = () => {};
    mocks.pick.mockImplementationOnce(() => new Promise((resolve) => (close = resolve)));

    const first = pickFileText('application/json');
    expect(await pickFileText('application/json')).toBeNull();
    expect(mocks.pick).toHaveBeenCalledTimes(1);

    close({ canceled: true });
    expect(await first).toBeNull();

    mocks.pick.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///c/b.json' }] });
    expect(await pickFileText('application/json')).toBe('text');
    expect(mocks.pick).toHaveBeenCalledTimes(2);
  });

  it('opens again after a file the device could not read', async () => {
    mocks.pick.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///c/a.json' }] });
    mocks.read.mockRejectedValueOnce(new Error('unreadable'));

    await expect(pickFileText('application/json')).rejects.toThrow('unreadable');
    expect(await pickFileText('application/json')).toBe('text');
  });
});

describe('writeCacheFile', () => {
  it('writes the text as a file in the cache and hands back its uri', async () => {
    expect(await writeCacheFile('metri-food.csv', 'date,meal')).toBe(
      'file:///cache/metri-food.csv',
    );
    expect(mocks.write).toHaveBeenCalledWith('file:///cache/metri-food.csv', 'date,meal');
  });
});
