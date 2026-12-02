import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { useDebounced } from './useDebounced';

const hook = (initial: string) =>
  renderHook(({ value }: { value: string }) => useDebounced(value, 150), {
    initialProps: { value: initial },
  });

describe('useDebounced', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('lands a change once the typing has held still', async () => {
    const { result, rerender } = await hook('ri');
    await rerender({ value: 'ric' });
    await rerender({ value: 'rice' });
    expect(result.current).toBe('ri');
    await act(() => jest.advanceTimersByTime(149));
    expect(result.current).toBe('ri');
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('rice');
  });

  // The first letter shows its matches, not the whole list for a beat.
  it('starts a search at once', async () => {
    const { result, rerender } = await hook('');
    await rerender({ value: 'b' });
    expect(result.current).toBe('b');
  });

  it('clears at once, and the old word never comes back', async () => {
    const { result, rerender } = await hook('rice');
    await rerender({ value: '' });
    expect(result.current).toBe('');
    await act(() => jest.advanceTimersByTime(500));
    expect(result.current).toBe('');
    await rerender({ value: 'o' });
    expect(result.current).toBe('o');
  });
});
