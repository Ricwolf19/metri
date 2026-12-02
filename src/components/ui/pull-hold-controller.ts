import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { withTiming, type SharedValue } from 'react-native-reanimated';

import {
  ARM_MS,
  INITIAL_PULL,
  reducePullHold,
  SHOW_MS,
  STALE_MS,
  type PullHold,
  type PullHoldEvent,
} from './pull-hold';

/** How fast the indicator and its two words come and go: a blink, no spring. */
const FADE = { duration: 120 };

/**
 * Drives the pure `reducePullHold` from the scroll view's drag events and
 * paints the indicator (`PullIndicator`): a module-scope factory, so the
 * shared-value writes and the mutable bookkeeping stay out of render (the same
 * shape as `scroll-edge` and the toast's controller). The handlers are created
 * once and passed straight to the scroll view, so a re-render never re-creates
 * them; every scroll event is forwarded on (the top bar's divider reads it too).
 * `shown` and `armed` run 0…1; `onArmed` plays the cue as the pull arms.
 * `dispose` stops its timers when the screen unmounts, so a pull under way
 * never arms (and buzzes) for a screen that is gone.
 */
export const makePullHoldController = (
  shown: SharedValue<number>,
  armed: SharedValue<number>,
  forward: (e: NativeSyntheticEvent<NativeScrollEvent>) => void,
  onArmed: () => void,
) => {
  let state: PullHold = INITIAL_PULL;
  let fire: () => void = () => {};
  let enabled = false;
  let timers: ReturnType<typeof setTimeout>[] = [];

  const stopTimers = () => {
    for (const t of timers) clearTimeout(t);
    timers = [];
  };

  const apply = (e: PullHoldEvent) => {
    if (!enabled) return;
    const was = state;
    const next = reducePullHold(was, e);
    const released = next.phase === 'released';
    state = released ? INITIAL_PULL : next;

    // A new pull: the indicator comes up after a scroll's first instant, the
    // time-armed pull arms after `ARM_MS`, and a drag whose end never comes is let go.
    if (e.type === 'beginDrag') stopTimers();
    if (e.type === 'beginDrag' && state.phase === 'pulling') {
      timers = [
        setTimeout(() => apply({ type: 'show' }), SHOW_MS),
        setTimeout(() => apply({ type: 'arm' }), ARM_MS),
        setTimeout(() => apply({ type: 'cancel' }), STALE_MS),
      ];
    }
    if (state.phase === 'idle') stopTimers();

    if (state.shown !== was.shown) shown.value = withTiming(state.shown ? 1 : 0, FADE);
    const isArmed = state.phase === 'armed';
    if (isArmed !== (was.phase === 'armed')) {
      armed.value = withTiming(isArmed ? 1 : 0, FADE);
      if (isArmed) onArmed();
    }
    if (released) fire();
  };

  const at = (e: NativeSyntheticEvent<NativeScrollEvent>) => e.nativeEvent.contentOffset.y;

  return {
    /** Point the controller at the current handler; `undefined` switches it off. */
    configure: (onFire: (() => void) | undefined) => {
      enabled = !!onFire;
      fire = onFire ?? (() => {});
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      forward(e);
      apply({ type: 'scroll', y: at(e) });
    },
    onScrollBeginDrag: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      apply({ type: 'beginDrag', atTop: at(e) <= 0 });
    },
    onScrollEndDrag: () => {
      apply({ type: 'endDrag' });
    },
    /** The screen is gone: drop the pull under way and its timers. */
    dispose: () => {
      stopTimers();
      state = INITIAL_PULL;
    },
  };
};
