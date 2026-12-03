import { View } from 'react-native';

type Props = {
  /** A list row's card (`ReorderRow`) or a strip's pill (the session's chips). */
  shape: 'card' | 'pill';
  /** The item's own spacing, so the slot is exactly the item's size inside its cell. */
  className?: string;
};

/**
 * The phantom slot of a drag to reorder (owner's call, 2026-12-03): a dashed
 * outline, the size of the item, where it will land when let go. It fills the
 * cell-sized box the `ReorderableList` draws under the rows (`renderDropIndicator`)
 * and slides from place to place as the others make room, so the final place is
 * on screen before the drop. Lime like the lifted item: it is the drag's target.
 * Decoration — a screen reader moves items through named actions instead.
 */
export const ReorderSlot = ({ shape, className }: Props) => (
  <View
    pointerEvents="none"
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    className={[
      'flex-1 border-2 border-dashed border-brand/60 bg-brand/5',
      shape === 'card' ? 'rounded-card' : 'rounded-full',
      className ?? '',
    ].join(' ')}
  />
);
