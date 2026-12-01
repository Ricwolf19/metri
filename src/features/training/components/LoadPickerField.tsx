import { Pressable, Text, View } from 'react-native';

import { UnitSuffix } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

type Props = {
  /** The total (or ONE dumbbell), in the display unit; empty until there is one. */
  value: string;
  unitLabel: string;
  onPress: () => void;
  /** What the tap opens, for a screen reader; an optional weight says it may stay empty. */
  hint: string;
  /** Shown but not pressable (another set of the exercise is being corrected). */
  disabled?: boolean;
};

/**
 * The live row's weight field, in every mode: not a keyboard but the load
 * sheet (owner's call, 2026-12-01: no keyboard in the row for the weight).
 * Where the load is picked — plates, a pin, a rack dumbbell — the sheet builds
 * a number the gym holds; where it is typed — the load added to body weight, a
 * band, a kettlebell, a plain total — the sheet opens on its field with the
 * keyboard up and the plates under it. The bar's ± change the number without
 * opening anything. It looks exactly like the reps field beside it (`SetInput`:
 * the number on the left, the unit in its own box) with nothing inside it but
 * the number: empty, it is an empty box, its spoken name still says what it
 * wants.
 */
export const LoadPickerField = ({
  value: draft,
  unitLabel,
  onPress,
  hint,
  disabled = false,
}: Props) => {
  const t = useT();
  // Written like the field it stands in for: the lifter's decimal separator.
  const value = useNumberFormat().field(draft);
  const empty = value === '';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={
        empty
          ? `${t('training.weight')} (${unitLabel})`
          : `${t('training.weight')}: ${value} ${unitLabel}`
      }
      accessibilityHint={hint}
      className="min-h-12 flex-row items-stretch overflow-hidden rounded-field border border-ink-500 bg-ink-900 active:bg-ink-850"
    >
      <View className="min-w-0 flex-1 justify-center px-2.5 py-2">
        {empty ? null : (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="text-base tabular-nums text-ink-50"
          >
            {value}
          </Text>
        )}
      </View>
      <View className="items-center justify-center border-l border-ink-700 bg-ink-850 px-2">
        <UnitSuffix label={unitLabel} />
      </View>
    </Pressable>
  );
};
