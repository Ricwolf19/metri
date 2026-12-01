import type { ComponentType } from 'react';
import { Pressable, Text } from 'react-native';

import type { IconProps } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useTheme } from '@/theme/theme-context';

type Props = {
  label: string;
  Icon: ComponentType<IconProps>;
  onPress: () => void;
  /** For a control that opens and closes what it sits over. */
  expanded?: boolean;
};

/**
 * A small action on a section's title line (`SectionLabel`'s `right`): a word
 * and a glyph after it. The line is a label's height, so the target reaches
 * 44 dp around it.
 */
export const SectionAction = ({ label, Icon, onPress, expanded }: Props) => {
  const { muted } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityState={expanded == null ? undefined : { expanded }}
      className="flex-row items-center gap-1"
    >
      <Text
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="text-xs font-sans-semibold text-ink-300"
      >
        {label}
      </Text>
      <Icon color={muted} size={14} />
    </Pressable>
  );
};
