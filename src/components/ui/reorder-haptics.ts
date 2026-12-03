import { runOnJS } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';

/*
 * The touch cues of a drag to reorder, as the worklets a `ReorderableList`
 * calls on the UI thread (`onDragStart`, `onIndexChange`, `onDragEnd`). Shared
 * by `ReorderList` and the session's chip strip, so a lift feels the same
 * everywhere.
 */

/** Picked up: the row or chip leaves its place and follows the finger. */
export const onReorderLift = (): void => {
  'worklet';
  runOnJS(haptic)('lift');
};

/** The phantom slot moved one place: the item would now land there. */
export const onReorderStep = (): void => {
  'worklet';
  runOnJS(haptic)('tick');
};

/** Let go: the item settles into the slot. */
export const onReorderDrop = (): void => {
  'worklet';
  runOnJS(haptic)('tap');
};
