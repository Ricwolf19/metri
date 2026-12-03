import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', () => ({
  // The controller only ever assigns the timing's target; the stub makes that target readable.
  withTiming: (to: number) => to,
}));

const { makePullHoldController } = await import('./pull-hold-controller');
const { ARM_MS, ARM_PULL, ARM_TRAVEL, PULL_SLOP, SHOW_MS, STALE_MS } = await import('./pull-hold');

const event = (y: number) => ({ nativeEvent: { contentOffset: { y } } }) as never;
/** A finger at `y` on the page (`fingers` down in all). */
const touch = (y: number, x = 180, fingers = 1) =>
  ({ nativeEvent: { pageX: x, pageY: y, touches: Array.from({ length: fingers }) } }) as never;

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
    c.onScrollEndDrag(event(0));
    c.touch.onTouchStart(touch(100));
    c.touch.onTouchMove(touch(100 + ARM_TRAVEL));
    c.touch.onTouchEnd();

    expect(fire).not.toHaveBeenCalled();
    expect(shown.value).toBe(0);
    expect(c.touch.onMoveShouldSetResponderCapture()).toBe(false);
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

    c.onScrollEndDrag(event(0));
    expect(fire).toHaveBeenCalledTimes(1);
    expect(shown.value).toBe(0);
    expect(armed.value).toBe(0);
  });

  // The owner's report of 2026-12-03 (Pixel 8): at rest at the top the pull never
  // started, again and again, until the page had been scrolled a little and back.
  // A page resting a pixel off zero (0.38 dp there) read as scrolled.
  it('starts a pull from a page resting a pixel off the top', () => {
    const { c, fire } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0.38));
    vi.advanceTimersByTime(ARM_MS);
    c.onScrollEndDrag(event(0));
    expect(fire).toHaveBeenCalledTimes(1);
  });

  // The same report, the other way it goes unseen: the scroll view never takes a
  // pull that starts at the top (and never takes one on a page that fits the
  // screen), so no drag event comes at all — no begin, no scroll, no end. Only
  // the finger's own touches say anything, and they are enough.
  it('opens on a finger pulled down at the top and let go, with no drag event at all', () => {
    const { c, fire, shown, armed, cue } = setup();
    c.configure(fire);

    c.touch.onTouchStart(touch(120));
    c.touch.onTouchMove(touch(120 + PULL_SLOP - 1));
    expect(shown.value).toBe(0);
    c.touch.onTouchMove(touch(120 + PULL_SLOP));
    // "Pull to search", at once: the finger has gone further than any scroll view waits.
    expect(shown.value).toBe(1);
    expect(armed.value).toBe(0);

    c.touch.onTouchMove(touch(120 + ARM_TRAVEL));
    // "Release to search"
    expect(armed.value).toBe(1);
    expect(cue).toHaveBeenCalledTimes(1);
    expect(fire).not.toHaveBeenCalled();

    c.touch.onTouchEnd();
    expect(fire).toHaveBeenCalledTimes(1);
    expect(shown.value).toBe(0);
    expect(armed.value).toBe(0);
  });

  it('opens nothing for a finger let go before it armed, or pushed back up first', () => {
    const { c, fire, armed } = setup();
    c.configure(fire);

    c.touch.onTouchStart(touch(100));
    c.touch.onTouchMove(touch(100 + ARM_TRAVEL - 1));
    c.touch.onTouchEnd();
    expect(fire).not.toHaveBeenCalled();

    c.touch.onTouchStart(touch(100));
    c.touch.onTouchMove(touch(100 + ARM_TRAVEL));
    expect(armed.value).toBe(1);
    c.touch.onTouchMove(touch(100 + ARM_TRAVEL / 2));
    expect(armed.value).toBe(0);
    c.touch.onTouchEnd();
    expect(fire).not.toHaveBeenCalled();
  });

  // A finger that goes up scrolls the page; one that goes sideways swipes a strip.
  it('never pulls for a finger going up or sideways', () => {
    const { c, fire, shown } = setup();
    c.configure(fire);

    c.touch.onTouchStart(touch(300));
    c.touch.onTouchMove(touch(300 - PULL_SLOP));
    c.touch.onTouchMove(touch(300 + ARM_TRAVEL));
    c.touch.onTouchEnd();

    c.touch.onTouchStart(touch(300, 100));
    c.touch.onTouchMove(touch(300 + 10, 100 + PULL_SLOP));
    c.touch.onTouchMove(touch(300 + ARM_TRAVEL, 100 + PULL_SLOP));
    c.touch.onTouchEnd();

    expect(shown.value).toBe(0);
    expect(fire).not.toHaveBeenCalled();
  });

  it('never pulls for a finger that goes down on a scrolled page, or with a second finger', () => {
    const { c, fire, shown } = setup();
    c.configure(fire);

    c.onScroll(event(240));
    c.touch.onTouchStart(touch(100));
    c.touch.onTouchMove(touch(100 + ARM_TRAVEL));
    c.touch.onTouchEnd();

    c.onScroll(event(0));
    c.touch.onTouchStart(touch(100, 180, 2));
    c.touch.onTouchMove(touch(100 + ARM_TRAVEL, 180, 2));
    c.touch.onTouchEnd();

    expect(shown.value).toBe(0);
    expect(fire).not.toHaveBeenCalled();
  });

  // Android's long page: the scroll view takes the touch past its own slop, the
  // finger's touches are cancelled and its drag events carry the pull on. One
  // pull, one open, whichever end comes.
  it('hands a finger pull over to the drag when the scroll view takes it, and opens once', () => {
    const { c, fire } = setup();
    c.configure(fire);

    c.touch.onTouchStart(touch(100));
    c.touch.onTouchMove(touch(106));
    c.touch.onTouchCancel();
    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(ARM_MS);
    c.onScrollEndDrag(event(0));
    c.touch.onTouchEnd();
    expect(fire).toHaveBeenCalledTimes(1);
  });

  it('lets a drag pull end only through the drag, even if the touch is cancelled after it began', () => {
    const { c, fire, armed } = setup();
    c.configure(fire);

    c.touch.onTouchStart(touch(100));
    c.onScrollBeginDrag(event(0));
    c.touch.onTouchCancel();
    vi.advanceTimersByTime(ARM_MS);
    expect(armed.value).toBe(1);
    c.onScrollEndDrag(event(0));
    expect(fire).toHaveBeenCalledTimes(1);
  });

  // A card a pull began on must not be pressed too when the pull is let go: only
  // a finger's pull under way asks for the touch.
  it('asks for the touch only while a finger pull is under way', () => {
    const { c, fire } = setup();
    c.configure(fire);

    c.touch.onTouchStart(touch(100));
    expect(c.touch.onMoveShouldSetResponderCapture()).toBe(false);
    c.touch.onTouchMove(touch(100 + PULL_SLOP));
    expect(c.touch.onMoveShouldSetResponderCapture()).toBe(true);
    c.touch.onTouchEnd();
    expect(c.touch.onMoveShouldSetResponderCapture()).toBe(false);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(ARM_MS);
    expect(c.touch.onMoveShouldSetResponderCapture()).toBe(false);
  });

  it('opens nothing for a pull let go before it armed, and drops the indicator', () => {
    const { c, fire, shown, cue } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(SHOW_MS + 20);
    expect(shown.value).toBe(1);
    c.onScrollEndDrag(event(0));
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
    c.onScrollEndDrag(event(8));

    expect(shown.value).toBe(0);
    expect(fire).not.toHaveBeenCalled();
  });

  it('never starts from a drag that begins further down the page', () => {
    const { c, fire, shown } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(120));
    vi.advanceTimersByTime(ARM_MS);
    c.onScrollEndDrag(event(120));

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
    c.onScrollEndDrag(event(-ARM_PULL));
    expect(fire).toHaveBeenCalledTimes(1);
  });

  it('lets go of a pull whose end never came', () => {
    const { c, fire, shown } = setup();
    c.configure(fire);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(STALE_MS);
    expect(shown.value).toBe(0);
    c.onScrollEndDrag(event(0));

    c.touch.onTouchStart(touch(100));
    c.touch.onTouchMove(touch(100 + ARM_TRAVEL));
    vi.advanceTimersByTime(STALE_MS);
    expect(shown.value).toBe(0);
    c.touch.onTouchEnd();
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
    c.onScrollEndDrag(event(0));
    expect(fire).not.toHaveBeenCalled();
  });

  it('configure(undefined) switches a live controller off', () => {
    const { c, fire } = setup();
    c.configure(fire);
    c.configure(undefined);

    c.onScrollBeginDrag(event(0));
    vi.advanceTimersByTime(ARM_MS);
    c.onScrollEndDrag(event(0));
    expect(fire).not.toHaveBeenCalled();
  });
});
