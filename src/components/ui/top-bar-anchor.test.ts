import { afterEach, describe, expect, it } from 'vitest';

import { claimTopBar, topBarHeight } from './top-bar-anchor';

const releases: (() => void)[] = [];
const claim = (height: number) => {
  const release = claimTopBar(height);
  releases.push(release);
  return release;
};

describe('top bar anchor', () => {
  afterEach(() => {
    while (releases.length) releases.pop()?.();
  });

  it('is the status bar alone until a bar claims it: a tab draws no top bar', () => {
    expect(topBarHeight()).toBe(0);
  });

  it('follows the bar in focus, and falls back to none when it leaves', () => {
    const release = claim(49);
    expect(topBarHeight()).toBe(49);
    release();
    expect(topBarHeight()).toBe(0);
  });

  // A push can deliver the new screen's focus before the old screen's blur:
  // the late blur must not clear the bar that is now on top.
  it('ignores a release from a bar that was already covered', () => {
    const below = claim(49);
    claim(58);
    below();
    expect(topBarHeight()).toBe(58);
  });

  it('takes the screen below back when the one on top leaves first', () => {
    const top = claim(58);
    top();
    claim(49);
    expect(topBarHeight()).toBe(49);
  });

  it('releasing twice never clears a later claim', () => {
    const first = claim(49);
    first();
    claim(58);
    first();
    expect(topBarHeight()).toBe(58);
  });
});
