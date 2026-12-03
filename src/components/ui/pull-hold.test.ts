import { describe, expect, it } from 'vitest';

import {
  ARM_PULL,
  ARM_TRAVEL,
  INITIAL_PULL,
  PULL_SLOP,
  reducePullHold,
  type PullHoldEvent,
} from './pull-hold';

const run = (events: PullHoldEvent[]) => events.reduce(reducePullHold, INITIAL_PULL);
const top: PullHoldEvent = { type: 'beginDrag', y: 0 };
const down = (y: number, x = 0): PullHoldEvent => ({
  type: 'touchStart',
  x,
  y,
  offset: 0,
  fingers: 1,
});
const move = (y: number, x = 0): PullHoldEvent => ({ type: 'touchMove', x, y, fingers: 1 });

describe('pull at the top', () => {
  it('starts a pull only when the drag begins at the top', () => {
    expect(run([{ type: 'beginDrag', y: 120 }]).phase).toBe('idle');
    expect(run([top]).phase).toBe('pulling');
  });

  // Owner's report, 2026-12-03 (Pixel 8): a page at rest a pixel off zero read as
  // scrolled, so every pull at the top was thrown away until a scroll set it to 0.
  it('counts a page resting a pixel or two off zero as the top', () => {
    expect(run([{ type: 'beginDrag', y: 0.38 }]).phase).toBe('pulling');
    expect(run([{ type: 'beginDrag', y: 2 }]).phase).toBe('pulling');
    expect(run([{ type: 'beginDrag', y: 3 }]).phase).toBe('idle');
    expect(run([{ type: 'touchStart', x: 0, y: 0, offset: 0.76, fingers: 1 }]).phase).toBe(
      'touched',
    );
  });

  // The bug: a release before a full second's hold went back to idle, and a
  // release was what everyone did. Android reports nothing while a finger pulls
  // at the top — no scroll event, no depth — so time is all there is to arm on.
  it('opens on letting go of a pull that armed, with nothing reported in between', () => {
    const armed = run([top, { type: 'show' }, { type: 'arm' }]);
    expect(armed).toMatchObject({ phase: 'armed', shown: true });
    expect(reducePullHold(armed, { type: 'endDrag' }).phase).toBe('released');
  });

  it('lets a quick flick at the top go without opening', () => {
    expect(run([top, { type: 'show' }, { type: 'endDrag' }])).toEqual(INITIAL_PULL);
  });

  it('cancels when the content scrolls: the finger was scrolling, not pulling', () => {
    expect(run([top, { type: 'scroll', y: 12 }, { type: 'arm' }])).toEqual(INITIAL_PULL);
    // An armed pull is a scroll too once the page moves.
    expect(run([top, { type: 'arm' }, { type: 'scroll', y: 30 }]).phase).toBe('idle');
    // Android's one overscroll event at the top changes nothing.
    expect(run([top, { type: 'scroll', y: 0 }, { type: 'arm' }]).phase).toBe('armed');
    // Nor does a finger's pull survive the page moving under it.
    expect(run([down(100), move(100 + PULL_SLOP), { type: 'scroll', y: 30 }])).toEqual(
      INITIAL_PULL,
    );
  });

  // iOS bounces: the pull's depth arms it, and pushing back disarms it.
  it('arms an iOS pull by its depth, not by time, and disarms it pushed back', () => {
    const shallow = run([top, { type: 'scroll', y: -10 }]);
    expect(shallow).toMatchObject({ phase: 'pulling', shown: true, overscrolled: true });
    expect(reducePullHold(shallow, { type: 'arm' }).phase).toBe('pulling');
    const deep = reducePullHold(shallow, { type: 'scroll', y: -ARM_PULL });
    expect(deep.phase).toBe('armed');
    // A little give keeps it armed; most of the way back, or the top, does not.
    expect(reducePullHold(deep, { type: 'scroll', y: -ARM_PULL * 0.75 }).phase).toBe('armed');
    expect(reducePullHold(deep, { type: 'scroll', y: -ARM_PULL * 0.25 }).phase).toBe('pulling');
    expect(reducePullHold(deep, { type: 'scroll', y: 0 }).phase).toBe('pulling');
  });

  // A pull the scroll view never reports as a drag: the finger alone tells it.
  it('arms a finger pull by its travel, and disarms it pushed back', () => {
    expect(run([down(100), move(100 + PULL_SLOP - 1)]).phase).toBe('touched');
    const pulling = run([down(100), move(100 + PULL_SLOP)]);
    expect(pulling).toMatchObject({ phase: 'pulling', shown: true, source: 'finger' });
    // Time arms only a drag the scroll view reports.
    expect(reducePullHold(pulling, { type: 'arm' }).phase).toBe('pulling');
    const armed = reducePullHold(pulling, move(100 + ARM_TRAVEL));
    expect(armed.phase).toBe('armed');
    expect(reducePullHold(armed, move(100 + ARM_TRAVEL * 0.75)).phase).toBe('armed');
    expect(reducePullHold(armed, move(100 + ARM_TRAVEL * 0.25)).phase).toBe('pulling');
    expect(reducePullHold(armed, { type: 'touchEnd' }).phase).toBe('released');
    expect(reducePullHold(pulling, { type: 'touchEnd' })).toEqual(INITIAL_PULL);
  });

  it('takes a finger going up, sideways or on a scrolled page for something else', () => {
    expect(run([down(100), move(100 - PULL_SLOP)])).toEqual(INITIAL_PULL);
    expect(run([down(100), move(100 + 4, PULL_SLOP)])).toEqual(INITIAL_PULL);
    // Mostly down, a little sideways, is still a pull.
    expect(run([down(100), move(100 + PULL_SLOP + 4, PULL_SLOP)]).phase).toBe('pulling');
    expect(run([{ type: 'touchStart', x: 0, y: 100, offset: 80, fingers: 1 }])).toEqual(
      INITIAL_PULL,
    );
    expect(run([{ type: 'touchStart', x: 0, y: 100, offset: 0, fingers: 2 }])).toEqual(
      INITIAL_PULL,
    );
    expect(run([down(100), { type: 'touchMove', x: 0, y: 200, fingers: 2 }])).toEqual(INITIAL_PULL);
  });

  // Each source ends only its own pull: a scroll view that takes the touch cancels
  // the finger's, and the drag it begins is ended by the drag, not by the finger.
  it('lets each source end only the pull it reports', () => {
    const finger = run([down(100), move(100 + ARM_TRAVEL)]);
    expect(reducePullHold(finger, { type: 'endDrag' })).toBe(finger);
    expect(reducePullHold(finger, { type: 'touchCancel' })).toEqual(INITIAL_PULL);
    const drag = run([down(100), top, { type: 'arm' }]);
    expect(drag).toMatchObject({ phase: 'armed', source: 'drag' });
    expect(reducePullHold(drag, { type: 'touchCancel' })).toBe(drag);
    expect(reducePullHold(drag, { type: 'touchEnd' })).toBe(drag);
    expect(reducePullHold(drag, move(400))).toBe(drag);
    // A finger pull the scroll view takes over keeps its indicator up.
    expect(reducePullHold(finger, top)).toMatchObject({ phase: 'pulling', shown: true });
  });

  it('opens once per drag: the next pull starts over', () => {
    const released = run([top, { type: 'arm' }, { type: 'endDrag' }]);
    expect(released.phase).toBe('released');
    // Bounce-back events after the release are not a pull.
    expect(reducePullHold(INITIAL_PULL, { type: 'scroll', y: -20 })).toEqual(INITIAL_PULL);
    expect(reducePullHold(INITIAL_PULL, { type: 'arm' })).toEqual(INITIAL_PULL);
    expect(reducePullHold(INITIAL_PULL, move(400))).toEqual(INITIAL_PULL);
  });

  it('lets go of a pull whose end never came', () => {
    expect(run([top, { type: 'arm' }, { type: 'cancel' }])).toEqual(INITIAL_PULL);
    expect(run([down(100), move(100 + ARM_TRAVEL), { type: 'cancel' }])).toEqual(INITIAL_PULL);
  });
});
