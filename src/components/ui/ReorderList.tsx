import { View } from 'react-native';
import ReorderableList, {
  type ReorderableListCellAnimations,
  type ReorderableListRenderItemInfo,
} from 'react-native-reorderable-list';

import { SCREEN_GUTTER, TOP_BAR_GAP } from './gutter';
import { onReorderDrop, onReorderLift, onReorderStep } from './reorder-haptics';
import { ReorderSlot } from './ReorderSlot';
import { useReorderableScrollEdge, type ScrollEdge } from './scroll-edge';

type Props<T> = {
  data: T[];
  keyExtractor: (item: T) => string;
  /** A `ReorderRow` per item, given its index for the screen reader's moves. */
  renderItem: (info: ReorderableListRenderItemInfo<T>) => React.ReactElement;
  /**
   * A drop that changed the order, or a screen reader's move: the item at
   * `from` now sits at `to`. Editors persist structure at once.
   */
  onMove: (from: number, to: number) => void;
  /** The editor's own fields and the section's label, above the rows. */
  header: React.ReactElement;
  /** Add and delete, under the rows. */
  footer: React.ReactElement;
  /** The screen's edge (`useScrollEdge`): the list scrolls itself under the top bar. */
  scrollEdge: ScrollEdge;
};

/*
 * The gutter lives on each block, never on the list's content: the phantom slot
 * is an absolute box the library lays at the content's corner, and Yoga places
 * one that way past or short of the content's padding depending on its errata.
 * With no padding there to disagree about, the slot lines up with the rows.
 */
const GUTTER = { paddingHorizontal: SCREEN_GUTTER };
const HEADER = { paddingTop: TOP_BAR_GAP, paddingHorizontal: SCREEN_GUTTER };
const SLOT = { flex: 1, paddingHorizontal: SCREEN_GUTTER };
const CONTENT = { paddingBottom: 40 };
/** The lifted row stays opaque (the library fades it to 0.75): the slot under it must not show through. */
const LIFT: ReorderableListCellAnimations = { opacity: 1 };

/**
 * An editor's list that reorders by dragging (owner's call, 2026-12-03): a hold
 * lifts the row (a grip starts at once), it follows the finger, the others make
 * room with a timing slide, a dashed phantom slot (`ReorderSlot`) shows where it
 * will land, auto-scroll takes over near the list's ends, and the drop persists
 * the order. Lift, each new slot and the drop are felt (`reorder-haptics`). A
 * screen reader moves rows one place through the row's own actions
 * (`ReorderRow`). The list IS the screen's scroller: the header and footer ride
 * in it, and it feeds the top bar's hairline.
 */
export const ReorderList = <T,>({
  data,
  keyExtractor,
  renderItem,
  onMove,
  header,
  footer,
  scrollEdge,
}: Props<T>) => {
  const onScroll = useReorderableScrollEdge(scrollEdge);
  return (
    <ReorderableList
      data={data}
      keyExtractor={keyExtractor}
      renderItem={(info) => <View style={GUTTER}>{renderItem(info)}</View>}
      renderDropIndicator={() => (
        <View style={SLOT}>
          <ReorderSlot shape="card" className="mb-2" />
        </View>
      )}
      onReorder={({ from, to }) => onMove(from, to)}
      onDragStart={onReorderLift}
      onIndexChange={onReorderStep}
      onDragEnd={onReorderDrop}
      cellAnimations={LIFT}
      // The lifted row draws its lime border from `useIsActive`.
      shouldUpdateActiveItem
      ListHeaderComponent={header}
      ListHeaderComponentStyle={HEADER}
      ListFooterComponent={footer}
      ListFooterComponentStyle={GUTTER}
      onScroll={onScroll}
      contentContainerStyle={CONTENT}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      // A header strip that scrolls sideways (the split's muscles): Android
      // 12+'s stretch overscroll caught the next swipe on it after a drag.
      overScrollMode="never"
    />
  );
};
