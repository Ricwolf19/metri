import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { SettingKeys, storage } from '@/lib/storage';

import { useSuggestionSetting } from './useSuggestionSetting';

const setting = async (templateId: string | null) =>
  renderHook(() => useSuggestionSetting(templateId));

describe('useSuggestionSetting', () => {
  beforeEach(() => {
    storage.remove(SettingKeys.setSuggestion);
  });

  it('offers a custom program the switch, off until it is turned on', async () => {
    const { result } = await setting('my-program');
    expect(result.current).toMatchObject({ offered: true, enabled: false });

    await act(() => result.current.setEnabled(true));
    expect(result.current.enabled).toBe(true);
    await act(() => result.current.setEnabled(false));
    expect(result.current.enabled).toBe(false);
  });

  it('keeps each program its own switch', async () => {
    const mine = await setting('my-program');
    const other = await setting('other-program');
    await act(() => mine.result.current.setEnabled(true));
    await act(() => other.result.current.setEnabled(true));
    await act(() => mine.result.current.setEnabled(false));
    expect(mine.result.current.enabled).toBe(false);
    expect(other.result.current.enabled).toBe(true);
    expect(JSON.parse(storage.getString(SettingKeys.setSuggestion) ?? '')).toEqual([
      'other-program',
    ]);
  });

  it.each([
    'metri-foundations',
    'metri-progression',
    'metri-home-3',
    'metri-home-4',
    'metri-home-5',
  ])('never offers the built-in %s, nor writes for it', async (preset) => {
    const { result } = await setting(preset);
    await act(() => result.current.setEnabled(true));
    expect(result.current).toMatchObject({ offered: false, enabled: false });
    expect(storage.getString(SettingKeys.setSuggestion)).toBeUndefined();
  });

  it('is off in a session with no program', async () => {
    const { result } = await setting(null);
    expect(result.current).toMatchObject({ offered: false, enabled: false });
  });

  // MMKV outlives app updates: a value it cannot read is no switch at all.
  it('reads an unreadable stored value as off, and writes over it', async () => {
    storage.set(SettingKeys.setSuggestion, '{"my-program":true');
    const { result } = await setting('my-program');
    expect(result.current.enabled).toBe(false);
    await act(() => result.current.setEnabled(true));
    expect(result.current.enabled).toBe(true);
  });
});
