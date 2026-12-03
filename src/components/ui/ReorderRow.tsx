import { Platform, Pressable, Text, View, type AccessibilityActionEvent } from 'react-native';
import { useIsActive, useReorderableDrag } from 'react-native-reorderable-list';

import { ChevronRightIcon, DragHandleIcon } from '@/components/icons';
import { useT } from '@/i18n';
import { announce } from '@/lib/announce';
import { useTheme } from '@/theme/theme-context';

import { stepTargets } from './reorder-math';
import { CARD_TITLE, META_TEXT } from './typography';

type Props = {
  title: string;
  subtitle?: string;
  /** Omit in `dragOnly` mode — a row that does nothing on tap must not look tappable. */
  onPress?: () => void;
  right?: React.ReactNode;
  dragLabel: string;
  /** Reordering only: the whole row drags on touch, with no tap affordance. */
  dragOnly?: boolean;
  /** Where the row stands — row `index` of `count` — for the screen reader's moves. */
  index: number;
  count: number;
  /**
   * The list's one reorder, the drop's and the screen reader's: "Move up" /
   * "Move down" call it with this row and the place next to it. The ends of
   * the list get only the move they can make.
   */
  onMove: (from: number, to: number) => void;
};

// Holding a tappable row this long lifts it (the platform's long press: a
// second-long hold read as nothing happening); when dragging is the row's
// only job, it lifts almost at once instead.
const DRAG_HOLD_MS = 500;
const DRAG_ONLY_HOLD_MS = 120;

/**
 * A draggable list row, an item of `ReorderList`. A tap opens the item;
 * holding the row (or pressing the grip, at once) lifts it: it follows the
 * finger with a lime border while the others make room around the phantom
 * slot, and the drop persists the order.
 *
 * In `dragOnly` mode the entire row is the handle: no chevron, no tap target —
 * every visible control does something, so nothing invites a dead press.
 *
 * To a screen reader the TEXT block is the row's element — opening it,
 * reading title and subtitle, and reordering through move up / move down
 * actions (a drag is not something a screen reader can perform), each saying
 * where the row landed. The row itself only routes touches: as an accessible
 * Pressable it swallowed the controls in `right` (a switch, a doc button) on
 * iOS, and the drag handle is hidden for the same reason.
 */
export const ReorderRow = ({
  title,
  subtitle,
  onPress,
  right,
  dragLabel,
  dragOnly = false,
  index,
  count,
  onMove,
}: Props) => {
  const t = useT();
  const { muted } = useTheme();
  const drag = useReorderableDrag();
  const lifted = useIsActive();

  const opens = !dragOnly && !!onPress;
  const { earlier, later } = stepTargets(index, count);
  const actions = [
    // Android's double-tap is ACTION_CLICK; iOS's goes to `onAccessibilityTap`.
    ...(opens && Platform.OS === 'android' ? [{ name: 'activate' }] : []),
    ...(earlier != null ? [{ name: 'moveUp', label: t('common.moveUp') }] : []),
    ...(later != null ? [{ name: 'moveDown', label: t('common.moveDown') }] : []),
  ];
  const moveTo = (to: number | null) => {
    if (to == null) return;
    onMove(index, to);
    // The row moves out from under the reader's focus: say where it landed.
    announce(t('reorder.position', { n: to + 1, total: count }));
  };
  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    const name = e.nativeEvent.actionName;
    if (name === 'activate' && opens) onPress?.();
    if (name === 'moveUp') moveTo(earlier);
    if (name === 'moveDown') moveTo(later);
  };

  return (
    <Pressable
      onPress={dragOnly ? undefined : onPress}
      onLongPress={drag}
      delayLongPress={dragOnly ? DRAG_ONLY_HOLD_MS : DRAG_HOLD_MS}
      accessible={false}
      className={[
        'mb-2 w-full flex-row items-center rounded-card border py-3 pl-1 pr-4',
        lifted ? 'border-brand bg-ink-750' : 'border-ink-600 bg-ink-800 active:bg-ink-750',
      ].join(' ')}
    >
      <View className="h-11 w-11 items-center justify-center">
        {dragOnly ? (
          <DragHandleIcon color={muted} size={20} />
        ) : (
          <Pressable
            onPressIn={drag}
            hitSlop={10}
            accessible={false}
            importantForAccessibility="no"
            className="h-11 w-11 items-center justify-center"
          >
            <DragHandleIcon color={muted} size={20} />
          </Pressable>
        )}
      </View>
      <View
        className="flex-1 pr-2"
        accessible
        accessibilityRole={opens ? 'button' : 'text'}
        accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
        accessibilityHint={dragLabel}
        accessibilityActions={actions}
        onAccessibilityAction={onAccessibilityAction}
        onAccessibilityTap={opens ? onPress : undefined}
      >
        <Text className={CARD_TITLE} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className={`mt-0.5 ${META_TEXT}`} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {dragOnly ? null : <ChevronRightIcon color={muted} />}
    </Pressable>
  );
};
