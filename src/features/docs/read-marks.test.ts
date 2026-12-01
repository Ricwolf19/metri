import { beforeEach, describe, expect, it, vi } from 'vitest';

// MMKV is native: an in-memory store stands in, the same key and string API.
const store = new Map<string, string>();
const set = vi.fn((key: string, value: string) => void store.set(key, value));
vi.mock('@/lib/storage', () => ({
  SettingKeys: { docsRead: 'docs.read' },
  storage: { getString: (key: string) => store.get(key), set },
}));

/** A fresh module each test: the marks are read from the store once, then cached. */
const load = async () => {
  vi.resetModules();
  return import('./read-marks');
};

describe('read marks', () => {
  beforeEach(() => {
    store.clear();
    set.mockClear();
  });

  it('keeps a guide marked across launches', async () => {
    (await load()).markDocRead('tdee');
    expect(JSON.parse(store.get('docs.read') ?? '[]')).toEqual(['tdee']);
    store.set('docs.read', JSON.stringify(['tdee', 'macros']));
    const again = await load();
    again.markDocRead('sleep');
    expect(JSON.parse(store.get('docs.read') ?? '[]')).toEqual(['tdee', 'macros', 'sleep']);
  });

  it('writes nothing for a guide already marked', async () => {
    const marks = await load();
    marks.markDocRead('tdee');
    marks.markDocRead('tdee');
    expect(set).toHaveBeenCalledTimes(1);
  });

  // MMKV outlives app updates: a value an older build (or a bad write) left must not throw.
  it('starts over from an unreadable value, keeping only ids', async () => {
    store.set('docs.read', '{not json');
    (await load()).markDocRead('tdee');
    expect(JSON.parse(store.get('docs.read') ?? '[]')).toEqual(['tdee']);
    store.set('docs.read', JSON.stringify(['macros', 7, null]));
    (await load()).markDocRead('sleep');
    expect(JSON.parse(store.get('docs.read') ?? '[]')).toEqual(['macros', 'sleep']);
  });
});
