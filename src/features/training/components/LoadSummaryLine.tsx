import { Pressable, Text, View } from 'react-native';

import { ChevronDownIcon } from '@/components/icons';
import { ScrollRow } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useTheme } from '@/theme/theme-context';

import type { LoadSummary } from '../load-summary';

/**
 * The live row's load under its fields, the way plate calculators read it
 * (Strong, Hevy, MacroFactor: the weight is the bar's total, the plates are
 * listed per side): what the number is loaded on, then what goes on each
 * side, in words — "Bar · 20 kg ▾" over "Each side: 20 × 2 + 2.5 kg".
 *
 * The kit is a labelled control where it can change — a bar opens the load
 * sheet, a machine re-asks how it is loaded — drawn as a chip with a chevron
 * inside a 44 dp target of its own; elsewhere ("Each dumbbell", "Added
 * weight") a plain label. Its line is always 44 dp, the check's, so the check
 * sits at the same height in every mode. The plates line under it is ONE line
 * that scrolls sideways, never wraps or clips: a lb side of five sizes runs
 * long, and wrapped it would grow the row from set to set.
 */
export const LoadSummaryLine = ({
  summary,
  onPress,
  disabled = false,
}: {
  summary: LoadSummary;
  /** The kit's tap (`summary.action`); absent, the kit is a plain label. */
  onPress?: () => void;
  disabled?: boolean;
}) => {
  const { muted } = useTheme();
  const { kit, detail } = summary;
  const detailText = detail ? (
    <Text numberOfLines={1} className="text-sm tabular-nums text-ink-100">
      {detail.label ? <Text className="text-ink-400">{detail.label}: </Text> : null}
      {detail.value}
    </Text>
  ) : null;

  return (
    <View className="min-w-0 flex-1">
      <View className="min-h-11 flex-row items-center">
        {kit && onPress ? (
          <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={kit}
            accessibilityHint={summary.hint ?? undefined}
            // The 44 dp frame is the target; the chip inside is what it looks like.
            className="min-h-11 max-w-full flex-row items-center"
          >
            <View className="max-w-full flex-row items-center gap-1 rounded-full border border-ink-600 bg-ink-900 py-1.5 pl-3 pr-2">
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className="shrink text-sm font-sans-semibold text-ink-100"
              >
                {kit}
              </Text>
              <ChevronDownIcon color={muted} size={14} />
            </View>
          </Pressable>
        ) : kit ? (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="text-sm font-sans-medium text-ink-300"
          >
            {kit}
          </Text>
        ) : (
          // No kit to name: the detail takes its line, beside the check.
          detailText
        )}
      </View>
      {kit && detailText ? (
        <ScrollRow className="items-center" surface="sunken">
          {detailText}
        </ScrollRow>
      ) : null}
    </View>
  );
};
