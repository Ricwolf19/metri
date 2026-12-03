import { describe, expect, it, vi } from 'vitest';

import { makeScrollRelay } from './scroll-relay';

const event = { nativeEvent: { contentOffset: { x: 0, y: 10 } } } as never;

describe('makeScrollRelay', () => {
  it('hands each event to the screen first, then to the listener', () => {
    const order: string[] = [];
    const relay = makeScrollRelay({ onScroll: () => order.push('screen') });
    relay.configure({ onScroll: () => order.push('listener') });
    relay.onScroll(event);
    expect(order).toEqual(['screen', 'listener']);
  });

  it('follows the listener it was last pointed at, and none once it is gone', () => {
    const first = vi.fn();
    const second = vi.fn();
    const relay = makeScrollRelay({});
    relay.configure({ onMomentumScrollEnd: first });
    relay.configure({ onMomentumScrollEnd: second });
    relay.onMomentumScrollEnd(event);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(event);
    relay.configure(undefined);
    relay.onMomentumScrollEnd(event);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('hands each event to every one of the screen’s own handlers, in order', () => {
    const order: string[] = [];
    const relay = makeScrollRelay(
      { onScrollBeginDrag: () => order.push('pull') },
      { onScrollBeginDrag: () => order.push('keyboard') },
    );
    relay.configure({ onScrollBeginDrag: () => order.push('listener') });
    relay.onScrollBeginDrag(event);
    expect(order).toEqual(['pull', 'keyboard', 'listener']);
  });

  it('skips the events neither side listens to', () => {
    const own = vi.fn();
    const relay = makeScrollRelay({ onScrollEndDrag: own });
    relay.onScrollBeginDrag(event);
    relay.onScrollEndDrag(event);
    expect(own).toHaveBeenCalledTimes(1);
  });
});
