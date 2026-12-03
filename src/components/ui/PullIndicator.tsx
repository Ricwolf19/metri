import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { ChevronDownIcon, SearchIcon } from '@/components/icons';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { CONTROL_FONT_SCALE } from './typography';

type Props = {
  /** 0 hidden … 1 up: the pull is under way. */
  shown: SharedValue<number>;
  /** 0 … 1: the pull is armed, and letting go opens the spotlight. */
  armed: SharedValue<number>;
};

/** How far the band drops in as it comes up. */
const DROP = 6;

/**
 * What a pull at the top of a tab says while the finger is down (Obsidian's
 * "Pull down to open command palette"): "Pull to search", then "Release to
 * search" once letting go opens it — in words, the accent colour and a glyph
 * that turns from an arrow into the magnifier, never colour alone. A solid band
 * across the top of the content: on Android nothing moves while a finger pulls
 * there, so it lies over the title row until the pull ends. Fades only, no
 * spring; its resting state is hidden, as no pull is under way. Hidden from
 * screen readers: the Search action on the menu's gear is their way in.
 */
export const PullIndicator = ({ shown, armed }: Props) => {
  const t = useT();
  const { accent } = useTheme();
  const band = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (shown.value - 1) * DROP }],
  }));
  const pull = useAnimatedStyle(() => ({ opacity: 1 - armed.value }));
  const release = useAnimatedStyle(() => ({ opacity: armed.value }));
  const row = 'flex-row items-center justify-center gap-2';
  const word = 'font-sans-semibold text-sm text-accent';
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={band}
      className="absolute inset-x-0 top-0 min-h-12 justify-center border-b border-ink-800 bg-ink-900 px-5 py-3"
    >
      <Animated.View style={pull} className={row}>
        <ChevronDownIcon color={accent} size={16} />
        <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} numberOfLines={1} className={word}>
          {t('spotlight.pull')}
        </Text>
      </Animated.View>
      <View className="absolute inset-0 justify-center px-5">
        <Animated.View style={release} className={row}>
          <SearchIcon color={accent} size={16} />
          <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} numberOfLines={1} className={word}>
            {t('spotlight.release')}
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
};
