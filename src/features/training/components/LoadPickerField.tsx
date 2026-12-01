import { Pressable, Text, View } from 'react-native';

import { DumbbellIcon } from '@/components/icons';
import { UnitSuffix } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

type Props = {
  /** The total, in the display unit; empty until a load is picked. */
  value: string;
  unitLabel: string;
  onPress: () => void;
  /** Shown but not pressable (another set of the exercise is being corrected). */
  disabled?: boolean;
};

/**
 * The weight field of an exercise loaded with plates, a pin stack or rack
 * dumbbells: not a keyboard but the load sheet, so the number is one the rack
 * can build — the prefill arrives as plates, and a change is a plate, a pin or
 * a dumbbell — unless the lifter typed it into the sheet's "Exact weight" on
 * purpose. Same box as `SetInput` (the reps field sits beside it), with the
 * dumbbell glyph saying where a tap leads. Empty, it is an empty box like
 * `SetInput`'s: no stand-in text ("Pick the load" never fit beside the reps,
 * owner's report 2026-12-01); its spoken name still says what it wants.
 */
export const LoadPickerField = ({ value: draft, unitLabel, onPress, disabled = false }: Props) => {
  const t = useT();
  const { info, muted } = useTheme();
  // Written like the field it stands in for: the lifter's decimal separator.
  const value = useNumberFormat().field(draft);
  const empty = value === '';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${t('training.weight')}: ${empty ? t('training.pickLoad') : `${value} ${unitLabel}`}`}
      accessibilityHint={t('training.pickLoadHint')}
      className="min-h-12 flex-row items-stretch overflow-hidden rounded-field border border-info/40 bg-ink-900 active:bg-ink-850"
    >
      <View className="min-w-0 flex-1 flex-row items-center gap-2 px-2.5 py-2">
        <DumbbellIcon color={empty ? muted : info} size={16} />
        {empty ? null : (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="min-w-0 flex-1 text-base tabular-nums text-ink-50"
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
