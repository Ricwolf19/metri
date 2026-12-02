import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', () => ({
  // The controller only ever assigns the timing's target; the stub makes that target readable.
  withTiming: (to: number) => to,
}));

const { makePullHoldController } = await import('./pull-hold-controller');
const { ARM_MS, ARM_PULL, SHOW_MS, STALE_MS } = await import('./pull-hold');

const event = (y: number) => ({ nativeEvent: { contentOffset: { y } } }) as never;

const setup = () => {
  const shown = { value: 0 };
  const armed = { value: 0 };
  const forward = vi.fn();
  const fire = vi.fn();
  const cue = vi.fn();
  const c = makePullHoldController(shown as never, armed as never, forward, cue);
  return { c, shown, armed, forward, fire, cue };
};

describe('pull-hold controller', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is inert until configured, and always forwards the scroll event', () => {
    const { c, forward, fire, shown } = setup();
    c.onScrollBeginDrag(event(0));
    c.onScroll(event(0));
    vi.advanceTimersByTime(ARM_MS + 50);
    c.onScrollEndDrag();

    expect(fire).not.toHaveBeenCalled();
    expect(shown.value).toBe(0);
    expect(forward).toHaveBeenCalledTimes(1);
  });

  // The owner's report: "we drag and hold but it is not getting active". The old
  // hold needed a full second of stillness and a release before it cancelled; on
  // Android nothing under the finger moves, so people pulled and let go. This is
  // that gesture as Android reports it: a drag that begins at the top, no scroll
  // event at all, and a release.
  it('opens when a pull at the top is let go once armed, with no scroll event between', () => {
    const { c, fire, shown, armed, cue } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(SHOW_MS - 1);
    expect(shown.value).toBe(0);
    vi.advanceTimersByTime(1);
    // "Pull to search"
    expect(shown.value).toBe(1);
    expect(armed.value).toBe(0);

    vi.advanceTimersByTime(ARM_MS - SHOW_MS);
    // "Release to search", with the light cue once.
    expect(armed.value).toBe(1);
    expect(cue).toHaveBeenCalledTimes(1);
    expect(fire).not.toHaveBeenCalled();

    c.onScrollEndDrag();
    expect(fire).toHaveBeenCalledTimes(1);
    expect(shown.value).toBe(0);
    expect(armed.value).toBe(0);
  });

  it('opens nothing for a pull let go before it armed, and drops the indicator', () => {
    const { c, fire, shown, cue } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(SHOW_MS + 20);
    expect(shown.value).toBe(1);
    c.onScrollEndDrag();
    vi.advanceTimersByTime(ARM_MS);

    expect(shown.value).toBe(0);
    expect(cue).not.toHaveBeenCalled();
    expect(fire).not.toHaveBeenCalled();
  });

  it('never shows for a scroll that merely began at the top', () => {
    const { c, fire, shown } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(SHOW_MS / 2);
    c.onScroll(event(8));
    vi.advanceTimersByTime(ARM_MS);
    c.onScrollEndDrag();

    expect(shown.value).toBe(0);
    expect(fire).not.toHaveBeenCalled();
  });

  it('never starts from a drag that begins further down the page', () => {
    const { c, fire, shown } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(120));
    vi.advanceTimersByTime(ARM_MS);
    c.onScrollEndDrag();

    expect(shown.value).toBe(0);
    expect(fire).not.toHaveBeenCalled();
  });

  // iOS bounces at the top: the pull arms by its depth, at once, without waiting.
  it('arms an iOS pull as soon as it is deep enough', () => {
    const { c, fire, armed, cue } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    c.onScroll(event(-ARM_PULL));
    expect(armed.value).toBe(1);
    expect(cue).toHaveBeenCalledTimes(1);
    c.onScrollEndDrag();
    expect(fire).toHaveBeenCalledTimes(1);
  });

  it('lets go of a pull whose end never came', () => {
    const { c, fire, shown } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(STALE_MS);
    expect(shown.value).toBe(0);
    c.onScrollEndDrag();
    expect(fire).not.toHaveBeenCalled();
  });

  // A tab left mid-pull (a deep link, the session opening over it): its timers
  // went on to arm the pull, buzz and paint for a screen that was gone.
  it('drops a pull under way and its timers once disposed', () => {
    const { c, fire, shown, armed, cue } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    c.dispose();
    vi.advanceTimersByTime(ARM_MS);
    expect(shown.value).toBe(0);
    expect(armed.value).toBe(0);
    expect(cue).not.toHaveBeenCalled();
    c.onScrollEndDrag();
    expect(fire).not.toHaveBeenCalled();
  });

  it('configure(undefined) switches a live controller off', () => {
    const { c, fire } = setup();
    c.configure(fire);
    c.configure(undefined);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(ARM_MS);
    c.onScrollEndDrag();
    expect(fire).not.toHaveBeenCalled();
  });
});
