import type {
  HostInstance,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';

import type { TranslationKey } from '@/i18n';

/** One stop of a tab's jump row: the id its `SectionLabel` anchors, and its name. */
export type JumpItem = { id: string; label: TranslationKey };

/** Room left between the pinned row and the section a jump lands on. */
export const JUMP_GAP = 12;

/**
 * How far down the visible page a section's top has to come before it counts
 * as the one being read: a third of the way under the row, so a heading that
 * just slid in under it is already the current section.
 */
const READ_LINE = 1 / 3;

/** Unreached scroll that still counts as the end of the page. */
const END_SLACK = 2;

/** Where the scroll view stands: its offset, its visible height, its content's height. */
export type ScrollView = { y: number; height: number; content: number };

/**
 * The offset that puts a section `anchorY` down the content just under the
 * pinned row (`covered` tall), clamped to the page's end when it is known.
 */
export const jumpOffset = (anchorY: number, covered: number, maxScroll?: number): number => {
  const y = Math.max(0, anchorY - covered - JUMP_GAP);
  return maxScroll == null ? y : Math.min(y, Math.max(0, maxScroll));
};

/**
 * The section being read: the last one whose top has passed the reading line
 * under the pinned row. At the end of the page every section left is in view
 * and none can climb any further, so the last one that shows wins — or the
 * last section, short, could never be lit.
 */
export const sectionInView = (
  tops: readonly { id: string; y: number }[],
  view: ScrollView,
  covered: number,
): string | null => {
  if (!tops.length || view.height <= 0) return null;
  const atEnd = view.y + view.height >= view.content - END_SLACK;
  const line = atEnd
    ? view.y + view.height - 1
    : view.y + covered + (view.height - covered) * READ_LINE;
  let current: string | null = null;
  for (const top of [...tops].sort((a, b) => a.y - b.y)) if (top.y <= line) current = top.id;
  return current;
};

/** A section heading's view: where it sits, relative to the scroll content. */
export type JumpNode = Pick<HostInstance, 'measureLayout'>;

/** What the jump needs from the scroll view (`KeyboardAwareScrollView`'s handle). */
export type JumpScroll = {
  scrollTo: (to: { y: number; animated: boolean }) => void;
  /** The content container every anchor is measured against. Missing from
   * React Native's types, present at runtime since 0.7x. */
  getInnerViewRef?: () => HostInstance | null;
};

type Scroll = NativeSyntheticEvent<NativeScrollEvent>;

const viewOf = ({ nativeEvent: e }: Scroll): ScrollView => ({
  y: e.contentOffset.y,
  height: e.layoutMeasurement.height,
  content: e.contentSize.height,
});

/**
 * A tab's jump row, the bookkeeping half: a module-scope factory (the shape of
 * `scroll-edge` and the hold-at-top controller), so the anchors, the scroll
 * position and the jump in flight live outside render and the handlers the
 * scroll view holds never change. React only hears two answers, and only
 * when they flip: the section being read and whether the row is pinned.
 *
 * Anchors measure themselves against the scroll content (`measureLayout`), on
 * demand: a heading's own layout never says when a block above it grew. A
 * jump to a section that has not mounted yet (a `Deferred` one) waits for it
 * and lands as it arrives. After a jump the row holds the section it went to
 * until a finger moves the page: at the end of the page the one tapped may be
 * unable to climb under the row, and the reading line alone would light
 * another.
 */
export const makeSectionJump = () => {
  const anchors = new Map<string, JumpNode>();
  const tops = new Map<string, number>();
  let scroll: () => JumpScroll | null = () => null;
  let animate = true;
  let tell: { active: (id: string | null) => void; pinned: (pinned: boolean) => void } = {
    active: () => {},
    pinned: () => {},
  };
  let row = { y: 0, height: 0 };
  let view: ScrollView = { y: 0, height: 0, content: 0 };
  let held: string | null = null;
  let pending: string | null = null;
  let active: string | null = null;
  let pinned = false;

  const measure = (id: string, then?: (y: number) => void) => {
    const node = anchors.get(id);
    const inner = scroll()?.getInnerViewRef?.();
    if (!node || !inner) return;
    node.measureLayout(inner, (_x, y) => {
      tops.set(id, y);
      then?.(y);
    });
  };

  // The row lights only once it is pinned: at rest it is the page's index,
  // not a reading of it. A held jump lights its section either way.
  const refresh = () => {
    const nowPinned = row.height > 0 && view.y > row.y + 0.5;
    if (nowPinned !== pinned) {
      pinned = nowPinned;
      tell.pinned(pinned);
    }
    const next =
      held ??
      (pinned
        ? sectionInView(
            [...tops].map(([id, y]) => ({ id, y })),
            view,
            row.height,
          )
        : null);
    if (next !== active) {
      active = next;
      tell.active(active);
    }
  };

  const remeasure = () => {
    for (const id of anchors.keys()) measure(id);
    refresh();
  };

  const land = (id: string) =>
    measure(id, (y) => {
      const max = view.height > 0 ? view.content - view.height : undefined;
      scroll()?.scrollTo({ y: jumpOffset(y, row.height, max), animated: animate });
    });

  return {
    /** Point the controller at the scroll view and at what React re-renders on. */
    configure: (next: {
      scroll: () => JumpScroll | null;
      animate: boolean;
      onActive: (id: string | null) => void;
      onPinned: (pinned: boolean) => void;
    }) => {
      scroll = next.scroll;
      animate = next.animate;
      tell = { active: next.onActive, pinned: next.onPinned };
    },
    register: (id: string, node: JumpNode) => {
      anchors.set(id, node);
      if (pending === id) {
        pending = null;
        land(id);
      } else measure(id, refresh);
    },
    unregister: (id: string, node: JumpNode) => {
      if (anchors.get(id) !== node) return;
      anchors.delete(id);
      tops.delete(id);
    },
    jumpTo: (id: string) => {
      held = id;
      refresh();
      if (anchors.has(id)) land(id);
      else pending = id;
    },
    /** The row's own frame in the content: where it pins, and how much it covers. */
    onRowLayout: (e: LayoutChangeEvent) => {
      row = { y: e.nativeEvent.layout.y, height: e.nativeEvent.layout.height };
      refresh();
    },
    onScroll: (e: Scroll) => {
      view = viewOf(e);
      refresh();
    },
    // A finger on the page ends a jump's hold; the headings are measured again
    // now, before the reading starts, since whatever mounted above them since
    // has moved them.
    onScrollBeginDrag: (e: Scroll) => {
      held = null;
      pending = null;
      view = viewOf(e);
      remeasure();
    },
    onMomentumScrollEnd: (e: Scroll) => {
      view = viewOf(e);
      remeasure();
    },
  };
};

export type SectionJump = ReturnType<typeof makeSectionJump>;
