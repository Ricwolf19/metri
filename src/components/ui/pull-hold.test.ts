import { describe, expect, it } from 'vitest';

import { ARM_PULL, INITIAL_PULL, reducePullHold, type PullHoldEvent } from './pull-hold';

const run = (events: PullHoldEvent[]) => events.reduce(reducePullHold, INITIAL_PULL);
const top: PullHoldEvent = { type: 'beginDrag', atTop: true };

describe('pull at the top', () => {
  it('starts a pull only when the drag begins at the top', () => {
    expect(run([{ type: 'beginDrag', atTop: false }]).phase).toBe('idle');
    expect(run([top]).phase).toBe('pulling');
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

  it('opens once per drag: the next pull starts over', () => {
    const released = run([top, { type: 'arm' }, { type: 'endDrag' }]);
    expect(released.phase).toBe('released');
    // Bounce-back events after the release are not a pull.
    expect(reducePullHold(INITIAL_PULL, { type: 'scroll', y: -20 })).toEqual(INITIAL_PULL);
    expect(reducePullHold(INITIAL_PULL, { type: 'arm' })).toEqual(INITIAL_PULL);
  });

  it('lets go of a drag whose end never came', () => {
    expect(run([top, { type: 'arm' }, { type: 'cancel' }])).toEqual(INITIAL_PULL);
  });
});
