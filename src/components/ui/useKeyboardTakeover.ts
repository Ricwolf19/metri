import { useState } from 'react';
import { KeyboardController, useKeyboardState } from 'react-native-keyboard-controller';

import { takenOver } from './keyboard-room';

/**
 * For a `KeyboardAwareScrollView`: once the lifter drags the page while the
 * keyboard is up, the page is theirs until the keyboard has fully hidden
 * (`takenOver`). Pass `held` as `disableScrollOnKeyboardHide` and
 * `onScrollBeginDrag` to the scroll view's drag events: the hide then leaves
 * the page where the lifter scrolled it, instead of jumping it back to where
 * the push left it and gliding down from there. Re-renders only when the
 * keyboard shows or hides, or the page is taken over.
 */
export const useKeyboardTakeover = () => {
  // True from the keyboard's `willShow` to its `didHide`: the hold is let go
  // only once the hide has run, never mid-animation.
  const keyboardUp = useKeyboardState((state) => state.isVisible);
  const [held, setHeld] = useState(false);
  const next = takenOver(held, keyboardUp);
  if (next !== held) setHeld(next);
  // Built once: a scroll view's handler never changes under it.
  const [onScrollBeginDrag] = useState(() => () => {
    const up = KeyboardController.isVisible();
    setHeld((was) => takenOver(was, up, true));
  });
  return { held: next, onScrollBeginDrag };
};
