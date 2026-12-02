import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

type ScrollHandler = (e: NativeSyntheticEvent<NativeScrollEvent>) => void;

/** The scroll view's events a caller of `Screen` can listen to. */
export type ScrollListener = {
  onScroll?: ScrollHandler;
  onScrollBeginDrag?: ScrollHandler;
  onScrollEndDrag?: ScrollHandler;
  onMomentumScrollEnd?: ScrollHandler;
};

/**
 * Hands each scroll event to the screen's own handlers first (the hold at the
 * top, the bar's divider), then to a caller's listener (a tab's jump row). A
 * module-scope factory built once, like the handlers it wraps: the listener is
 * re-pointed in an effect (`configure`), so a re-render never changes what the
 * native scroll view was given.
 */
export const makeScrollRelay = (own: ScrollListener) => {
  let listener: ScrollListener | undefined;
  const relay =
    (event: keyof ScrollListener): ScrollHandler =>
    (e) => {
      own[event]?.(e);
      listener?.[event]?.(e);
    };
  return {
    configure: (next: ScrollListener | undefined) => {
      listener = next;
    },
    onScroll: relay('onScroll'),
    onScrollBeginDrag: relay('onScrollBeginDrag'),
    onScrollEndDrag: relay('onScrollEndDrag'),
    onMomentumScrollEnd: relay('onMomentumScrollEnd'),
  };
};
