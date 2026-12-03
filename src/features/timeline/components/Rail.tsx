import { View } from 'react-native';

/** The rail's column: the discs centre on it, the cards start after it. */
export const RAIL_WIDTH = 36;

/**
 * The rail itself, drawn by every row of the list through its full height so
 * the segments meet into one line (a virtualized list has no view spanning its
 * rows). Decoration: hidden from screen readers.
 */
export const RailLine = () => (
  <View
    pointerEvents="none"
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    className="absolute bottom-0 top-0 bg-ink-700"
    style={{ width: 2, left: RAIL_WIDTH / 2 - 1 }}
  />
);
