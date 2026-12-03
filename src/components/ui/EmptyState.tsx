import { Text, View } from 'react-native';

import { surfaceFill } from './edge-fade';
import { useFill } from './surface';
import { HINT_TEXT } from './typography';

/**
 * The "this widget has nothing to show yet" block.
 *
 * Analytics widgets render it INSTEAD of hiding themselves: a metric that
 * disappears until it has data makes the app look unfinished and gives the
 * user no idea what would fill it. `hint` must say exactly what unlocks the
 * metric ("log 2 more sessions"), never a generic "no data".
 *
 * On the screen (or a sheet) it is a dashed box; inside a card or any panel
 * that paints its own fill it is the hint alone, centred where the content
 * would be — a box drawn inside a box only spends room (owner's call,
 * 2026-12-03). `Card` declares its fill (`OnSurface`), so no caller chooses.
 */
export const EmptyState = ({ hint }: { hint: string }) => {
  const boxed = useFill() === surfaceFill('base');
  return (
    <View
      className={`min-h-16 items-center justify-center ${
        boxed ? 'rounded-field border border-dashed border-ink-700 px-4 py-5' : 'px-2 py-3'
      }`}
    >
      <Text className={`text-center ${HINT_TEXT}`}>{hint}</Text>
    </View>
  );
};
