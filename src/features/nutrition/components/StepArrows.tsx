import { Pressable, Text, View } from 'react-native';

import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useTheme } from '@/theme/theme-context';

type Props = {
  onPrev: () => void;
  onNext: () => void;
  /** Nothing after the present: the diary has no tomorrow. */
  nextDisabled: boolean;
  prevLabel: string;
  nextLabel: string;
  /** Back to the present ("Today", "This week"), shown only while away from it. */
  reset?: { label: string; onPress: () => void } | null;
};

const ArrowButton = ({
  onPress,
  disabled,
  label,
  children,
}: {
  onPress: () => void;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) => (
  <Pressable
    // 31.5 dp disc + 8 dp each side clears the 44 dp floor.
    hitSlop={8}
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
    className={[
      'h-9 w-9 items-center justify-center rounded-full bg-ink-800',
      disabled ? 'opacity-30' : 'active:bg-ink-700',
    ].join(' ')}
  >
    {children}
  </Pressable>
);

/**
 * Previous / next beside a section's title: the day the diary shows, the week a report reads.
 * Away from the present a pill leads back to it in one tap.
 */
export const StepArrows = ({
  onPrev,
  onNext,
  nextDisabled,
  prevLabel,
  nextLabel,
  reset,
}: Props) => {
  const { muted } = useTheme();
  return (
    <View className="flex-row items-center gap-3">
      {reset ? (
        <Pressable
          onPress={reset.onPress}
          hitSlop={{ top: 8, bottom: 8 }}
          accessibilityRole="button"
          className="min-h-9 justify-center rounded-full border border-ink-600 px-3 active:bg-ink-800"
        >
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="text-xs font-sans-semibold text-ink-200"
          >
            {reset.label}
          </Text>
        </Pressable>
      ) : null}
      <ArrowButton onPress={onPrev} label={prevLabel}>
        <ChevronLeftIcon color={muted} size={18} />
      </ArrowButton>
      <ArrowButton onPress={onNext} disabled={nextDisabled} label={nextLabel}>
        <ChevronRightIcon color={muted} size={18} />
      </ArrowButton>
    </View>
  );
};
