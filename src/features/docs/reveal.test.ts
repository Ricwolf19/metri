import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeReveal, REVEAL_CAP_MS, SETTLE_MS } from './reveal';

describe('makeReveal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the body once every piece has laid out and nothing moved for a beat', () => {
    const show = vi.fn();
    const reveal = makeReveal(3, show);
    reveal.laidOut(0);
    reveal.laidOut(1);
    vi.advanceTimersByTime(SETTLE_MS * 2);
    // A piece still missing: the skeleton stays.
    expect(show).not.toHaveBeenCalled();
    reveal.laidOut(2);
    vi.advanceTimersByTime(SETTLE_MS - 1);
    expect(show).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(show).toHaveBeenCalledTimes(1);
  });

  // The native text draws after it lays out, and a block whose drawn height differs lays out
  // again: that move is what showed the page relocating, so it restarts the wait.
  it('waits again when a piece moves after they are all in', () => {
    const show = vi.fn();
    const reveal = makeReveal(2, show);
    reveal.laidOut(0);
    reveal.laidOut(1);
    vi.advanceTimersByTime(SETTLE_MS - 10);
    reveal.laidOut(0);
    vi.advanceTimersByTime(SETTLE_MS - 10);
    expect(show).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('counts a piece once however often it lays out', () => {
    const show = vi.fn();
    const reveal = makeReveal(2, show);
    reveal.laidOut(0);
    reveal.laidOut(0);
    vi.advanceTimersByTime(SETTLE_MS);
    expect(show).not.toHaveBeenCalled();
  });

  // Forgiving: a reader never sits behind a skeleton for long, whatever the phone.
  it('shows the body at the cap even if a piece never laid out', () => {
    const show = vi.fn();
    makeReveal(4, show).laidOut(0);
    vi.advanceTimersByTime(REVEAL_CAP_MS - 1);
    expect(show).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('shows once, and nothing after a layout that comes later', () => {
    const show = vi.fn();
    const reveal = makeReveal(1, show);
    reveal.laidOut(0);
    vi.advanceTimersByTime(REVEAL_CAP_MS * 2);
    reveal.laidOut(0);
    vi.advanceTimersByTime(REVEAL_CAP_MS * 2);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('shows an empty body at once', () => {
    const show = vi.fn();
    makeReveal(0, show);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('fires nothing once disposed', () => {
    const show = vi.fn();
    const reveal = makeReveal(1, show);
    reveal.laidOut(0);
    reveal.dispose();
    reveal.laidOut(0);
    vi.advanceTimersByTime(REVEAL_CAP_MS * 2);
    expect(show).not.toHaveBeenCalled();
  });
});
