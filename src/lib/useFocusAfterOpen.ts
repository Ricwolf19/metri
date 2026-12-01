import { useEffect, type RefObject } from 'react';
import type { TextInput } from 'react-native';

/**
 * How long after a Modal opens its field can take focus. `autoFocus` fires at
 * mount, which inside a Modal is before Android has shown the window, and no
 * keyboard comes up; a focus this long after the open raises it.
 */
const FOCUS_AFTER_OPEN_MS = 250;

/**
 * Focuses `ref`'s field a beat after `open` turns true — the keyboard a sheet
 * raises for its own field (the spotlight's search, the load sheet's typed
 * number). Closing before the beat cancels it.
 */
export const useFocusAfterOpen = (ref: RefObject<TextInput | null>, open: boolean): void => {
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => ref.current?.focus(), FOCUS_AFTER_OPEN_MS);
    return () => clearTimeout(timer);
  }, [ref, open]);
};
