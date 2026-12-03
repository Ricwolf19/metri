import { Pressable, Text } from 'react-native';

import { MinusIcon, PlusIcon } from '@/components/icons';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { CONTROL_FONT_SCALE } from './typography';

type Props = {
  onPress: () => void;
  /**
   * In-place toggles pass their state: `true` reads "Read less" with a minus,
   * and both are spoken as expanded or collapsed. Left out, it is a "Read more"
   * that opens the rest elsewhere (the detail screen), always a plus.
   */
  expanded?: boolean;
  size?: 'sm' | 'base';
  className?: string;
  /** Its spoken name when the words alone repeat down a list ("Read more about …"). */
  accessibilityLabel?: string;
};

/**
 * Its row is 23 dp tall at `sm` (a 16 dp line, `py-1`) and 27 at `base`: the
 * slop takes the target to 45 dp without pushing the copy around it apart.
 */
const SLOP = {
  sm: { top: 11, bottom: 11, left: 8, right: 8 },
  base: { top: 9, bottom: 9, left: 8, right: 8 },
} as const;

/**
 * "Read more" / "Read less" (owner's call, 2026-12-03): the accent words with
 * a plus, or a minus once open, and NO underline. A link (`TextLink`, lime and
 * underlined) opens knowledge or another screen; this shows more of the copy
 * right above it, so the two never look alike — a program's "Read more" sat
 * over its guide's link and read as a second one.
 */
export const ReadMoreButton = ({
  onPress,
  expanded,
  size = 'sm',
  className,
  accessibilityLabel,
}: Props) => {
  const t = useT();
  const { accent } = useTheme();
  const open = expanded === true;
  const Glyph = open ? MinusIcon : PlusIcon;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={SLOP[size]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      className={['flex-row items-center gap-1 self-start py-1', className ?? ''].join(' ')}
    >
      <Text
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className={[
          'font-sans-semibold text-accent',
          size === 'sm' ? 'text-xs leading-4' : 'text-sm leading-5',
        ].join(' ')}
      >
        {open ? t('common.readLess') : t('common.readMore')}
      </Text>
      <Glyph
        color={accent}
        size={size === 'sm' ? 14 : 16}
        testID={open ? 'read-more-minus' : 'read-more-plus'}
      />
    </Pressable>
  );
};
