import { describe, expect, it, vi } from 'vitest';

const timing = vi.fn((to: number) => to);
vi.mock('react-native-reanimated', () => ({
  // The factory only ever assigns the timing's target; the stub makes it readable.
  withTiming: (to: number) => timing(to),
  makeMutable: (init: number) => ({ value: init }),
  useSharedValue: (init: number) => ({ value: init }),
  useAnimatedScrollHandler: () => () => {},
}));

const { makeScrollEdge } = await import('./scroll-edge');

const at = (y: number) => ({ nativeEvent: { contentOffset: { y } } }) as never;

const setup = () => {
  timing.mockClear();
  const under = { value: 0 };
  return { under, edge: makeScrollEdge(under as never) };
};

describe('scroll edge', () => {
  it('shows the divider once content scrolls under the bar, and hides it back at the top', () => {
    const { under, edge } = setup();
    edge.onScroll(at(0));
    expect(under.value).toBe(0);
    edge.onScroll(at(12));
    expect(under.value).toBe(1);
    edge.onScroll(at(0));
    expect(under.value).toBe(0);
  });

  it('writes only when the answer flips, never once per scroll event', () => {
    const { edge } = setup();
    for (const y of [3, 40, 80, 120]) edge.onScroll(at(y));
    expect(timing).toHaveBeenCalledTimes(1);
  });

  // iOS reports a negative offset while the page is pulled down past its top;
  // a sub-pixel offset at rest is not a scroll either.
  it('keeps the bar clean while the page is pulled down or resting a fraction off', () => {
    const { under, edge } = setup();
    edge.onScroll(at(-30));
    edge.onScroll(at(0.3));
    expect(under.value).toBe(0);
    expect(timing).not.toHaveBeenCalled();
  });

  // A reorderable list scrolls on the UI thread: the same answer, the same single write.
  it('answers the same on the UI thread, for a reorderable list', () => {
    const { under, edge } = setup();
    for (const y of [0, 0.3, 20, 60]) edge.onOffsetOnUi(y);
    expect(under.value).toBe(1);
    edge.onOffsetOnUi(0);
    expect(under.value).toBe(0);
    expect(timing).toHaveBeenCalledTimes(2);
  });
});
