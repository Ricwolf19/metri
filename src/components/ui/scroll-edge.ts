import { useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import {
  makeMutable,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

/** How fast the top bar's divider comes and goes. */
const EDGE_FADE = { duration: 150 };

/** Past this the content's top is under the bar: a sub-pixel rest offset is not a scroll. */
const UNDER_PAST = 0.5;

/**
 * Whether content sits under the top bar: 1 once the page has scrolled, 0 at
 * its top. The bar's divider follows it (`TopBarFrame`) — iOS's scroll-edge
 * appearance, Material's "on scroll" state: at rest the bar is part of the
 * page, and the hairline only shows where it cuts the content off.
 *
 * A module-scope factory, so the bookkeeping and the shared-value writes stay
 * out of render (the React Compiler only sees a stable object coming out of
 * `useState`), and it writes only when the answer flips, never once per event.
 */
export const makeScrollEdge = (under: SharedValue<number>) => {
  let isUnder = false;
  // The UI thread keeps its own copy of the answer, for a worklet scroll handler.
  const shownOnUi = makeMutable(0);
  return {
    under,
    /** For a scroll view that reports to JS (`Screen`'s own, a FlashList). */
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = e.nativeEvent.contentOffset.y > UNDER_PAST;
      if (next === isUnder) return;
      isUnder = next;
      under.value = withTiming(next ? 1 : 0, EDGE_FADE);
    },
    /** The same test on the UI thread, for a reanimated scroll handler. */
    onOffsetOnUi: (y: number) => {
      'worklet';
      const next = y > UNDER_PAST ? 1 : 0;
      if (shownOnUi.value === next) return;
      shownOnUi.value = next;
      under.value = withTiming(next, EDGE_FADE);
    },
  };
};

export type ScrollEdge = ReturnType<typeof makeScrollEdge>;

/**
 * A scroll edge of the screen's own. A scroll `Screen` makes one for itself; a
 * static one cannot see a scroll it does not own, so a screen whose list
 * scrolls itself right under the bar (a FlashList) makes it here, hands it to
 * `Screen` (`scrollEdge`) and gives the list its `onScroll`, with
 * `scrollEventThrottle={16}`. Without it that bar never shows its divider.
 */
export const useScrollEdge = (): ScrollEdge => {
  const under = useSharedValue(0);
  const [edge] = useState(() => makeScrollEdge(under));
  return edge;
};

/** The edge's `onScroll` for a `ReorderableList`, which only takes a reanimated scroll handler. */
export const useReorderableScrollEdge = ({ onOffsetOnUi }: ScrollEdge) =>
  useAnimatedScrollHandler({
    onScroll: (e) => {
      onOffsetOnUi(e.contentOffset.y);
    },
  });
