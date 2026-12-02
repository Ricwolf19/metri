import { describe, expect, it, vi } from 'vitest';

import {
  JUMP_GAP,
  jumpOffset,
  makeSectionJump,
  sectionInView,
  type JumpNode,
  type JumpScroll,
} from './section-jump';

/** A scroll event: the offset, the visible height and the content's height. */
const scrolled = (y: number, height = 600, content = 3000) =>
  ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      layoutMeasurement: { width: 400, height },
      contentSize: { width: 400, height: content },
    },
  }) as never;

/** The row's layout in the content: where it pins and how tall it is. */
const rowAt = (y: number, height: number) =>
  ({ nativeEvent: { layout: { x: 0, y, width: 400, height } } }) as never;

/** A heading `y` down the content, measured against whatever it is given. */
const heading = (y: number): JumpNode & { y: number } => {
  const node = {
    y,
    measureLayout: (_to: unknown, ok: (x: number, y: number, w: number, h: number) => void) =>
      ok(0, node.y, 400, 28),
  };
  return node as JumpNode & { y: number };
};

const setup = () => {
  const scrollTo = vi.fn();
  const inner = {};
  const scroll: JumpScroll = { scrollTo, getInnerViewRef: () => inner as never };
  const active = vi.fn();
  const pinned = vi.fn();
  const jump = makeSectionJump();
  jump.configure({ scroll: () => scroll, animate: true, onActive: active, onPinned: pinned });
  // The title row above, the jump row 52 tall at y 100.
  jump.onRowLayout(rowAt(100, 52));
  return { jump, scrollTo, active, pinned };
};

describe('jumpOffset', () => {
  it('lands a heading just under the pinned row', () => {
    expect(jumpOffset(800, 52)).toBe(800 - 52 - JUMP_GAP);
  });

  it('never scrolls above the top or past the end of the page', () => {
    expect(jumpOffset(30, 52)).toBe(0);
    expect(jumpOffset(2900, 52, 2400)).toBe(2400);
  });
});

describe('sectionInView', () => {
  const tops = [
    { id: 'reports', y: 1800 },
    { id: 'today', y: 170 },
    { id: 'phase', y: 900 },
  ];

  it('is the last section whose heading passed the reading line, in page order', () => {
    const view = { y: 600, height: 600, content: 3000 };
    // Line: 600 + 52 + (600 - 52) / 3 ≈ 835: Phase (900) has not reached it yet.
    expect(sectionInView(tops, view, 52)).toBe('today');
    expect(sectionInView(tops, { ...view, y: 700 }, 52)).toBe('phase');
  });

  // A short last section can never climb under the row: at the end of the
  // page the last heading in view is the one being read.
  it('lights the last section in view at the end of the page', () => {
    expect(sectionInView(tops, { y: 2400, height: 600, content: 3000 }, 52)).toBe('reports');
  });

  it('reads nothing before the page is measured', () => {
    expect(sectionInView(tops, { y: 0, height: 0, content: 0 }, 52)).toBeNull();
    expect(sectionInView([], { y: 0, height: 600, content: 3000 }, 52)).toBeNull();
  });
});

describe('makeSectionJump', () => {
  it('scrolls to a mounted section, its heading just under the row', () => {
    const { jump, scrollTo } = setup();
    jump.register('phase', heading(900));
    jump.jumpTo('phase');
    expect(scrollTo).toHaveBeenCalledWith({ y: 900 - 52 - JUMP_GAP, animated: true });
  });

  it('measures the heading when asked, not when it mounted', () => {
    const { jump, scrollTo } = setup();
    const phase = heading(900);
    jump.register('phase', phase);
    // A block above it mounted since and pushed it down.
    phase.y = 1300;
    jump.jumpTo('phase');
    expect(scrollTo).toHaveBeenCalledWith({ y: 1300 - 52 - JUMP_GAP, animated: true });
  });

  // A `Deferred` section mounts after the tab: a tap before then must still land.
  it('waits for a section that has not mounted yet and lands as it arrives', () => {
    const { jump, scrollTo, active } = setup();
    jump.jumpTo('reports');
    expect(scrollTo).not.toHaveBeenCalled();
    expect(active).toHaveBeenLastCalledWith('reports');
    jump.register('reports', heading(1800));
    expect(scrollTo).toHaveBeenCalledWith({ y: 1800 - 52 - JUMP_GAP, animated: true });
  });

  it('drops a waiting jump once a finger moves the page', () => {
    const { jump, scrollTo } = setup();
    jump.jumpTo('reports');
    jump.onScrollBeginDrag(scrolled(40));
    jump.register('reports', heading(1800));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('clamps to the end of the page once its size is known', () => {
    const { jump, scrollTo } = setup();
    jump.onScroll(scrolled(0, 600, 2000));
    jump.register('reports', heading(1900));
    jump.jumpTo('reports');
    expect(scrollTo).toHaveBeenCalledWith({ y: 1400, animated: true });
  });

  it('jumps without animating under reduced motion', () => {
    const { jump, scrollTo } = setup();
    jump.configure({
      scroll: () => ({ scrollTo, getInnerViewRef: () => ({}) as never }),
      animate: false,
      onActive: () => {},
      onPinned: () => {},
    });
    jump.register('phase', heading(900));
    jump.jumpTo('phase');
    expect(scrollTo).toHaveBeenCalledWith({ y: 900 - 52 - JUMP_GAP, animated: false });
  });

  it('pins once the row reaches the top, and says so only when that flips', () => {
    const { jump, pinned } = setup();
    jump.onScroll(scrolled(50));
    expect(pinned).not.toHaveBeenCalled();
    jump.onScroll(scrolled(120));
    jump.onScroll(scrolled(400));
    expect(pinned).toHaveBeenCalledTimes(1);
    expect(pinned).toHaveBeenLastCalledWith(true);
    jump.onScroll(scrolled(0));
    expect(pinned).toHaveBeenLastCalledWith(false);
  });

  // At rest the row is the page's index, not a reading of it.
  it('lights the section being read only while the row is pinned', () => {
    const { jump, active } = setup();
    jump.register('today', heading(170));
    jump.register('phase', heading(900));
    jump.onScroll(scrolled(0));
    expect(active).not.toHaveBeenCalled();
    jump.onScroll(scrolled(700));
    expect(active).toHaveBeenLastCalledWith('phase');
    jump.onScroll(scrolled(300));
    expect(active).toHaveBeenLastCalledWith('today');
  });

  it('holds the section jumped to until a finger moves the page', () => {
    const { jump, active } = setup();
    jump.register('today', heading(170));
    jump.register('phase', heading(900));
    jump.register('reports', heading(2900));
    jump.jumpTo('phase');
    // The jump's own scroll passes other sections on its way: the row stays put.
    jump.onScroll(scrolled(300));
    jump.onScroll(scrolled(836));
    expect(active).toHaveBeenLastCalledWith('phase');
    jump.onScrollBeginDrag(scrolled(2400));
    expect(active).toHaveBeenLastCalledWith('reports');
  });

  it('forgets a heading that unmounted, but not one that replaced it', () => {
    const { jump, scrollTo } = setup();
    const first = heading(900);
    const second = heading(950);
    jump.register('phase', first);
    jump.register('phase', second);
    jump.unregister('phase', first);
    jump.jumpTo('phase');
    expect(scrollTo).toHaveBeenCalledWith({ y: 950 - 52 - JUMP_GAP, animated: true });
    jump.unregister('phase', second);
    scrollTo.mockClear();
    jump.jumpTo('phase');
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
