import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { claimTopBar } from './top-bar-anchor';

type Props = {
  /** 1 while content sits under the bar (`scroll-edge.ts`): the divider follows it. */
  under: SharedValue<number>;
  children: React.ReactNode;
};

/**
 * The fixed region a nested screen's top bar sits in (`Screen`'s `header`):
 * IN the layout above the content, never floating over it, so the content
 * starts under the bar and nothing needs a spacer guessed for its height. A
 * solid ink-900, the page's own colour, so at rest the bar reads as part of
 * the page; the hairline under it shows only while content is cut by it.
 *
 * While its screen is in focus it holds the toast anchor at its measured
 * height (`top-bar-anchor.ts`) — measured, because the bar grows with a
 * two-line title or a larger font, and with the session bar under it while a
 * session runs (`ActiveSessionBar`, inside this frame, so its hairline draws
 * under both), and a toast must never cover it.
 */
export const TopBarFrame = ({ under, children }: Props) => {
  const [height, setHeight] = useState(0);
  useFocusEffect(useCallback(() => (height > 0 ? claimTopBar(height) : undefined), [height]));
  const divider = useAnimatedStyle(() => ({ opacity: under.value }));

  return (
    <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)} className="bg-ink-900">
      {children}
      <Animated.View
        pointerEvents="none"
        style={divider}
        className="absolute bottom-0 left-0 right-0 h-px bg-ink-700"
      />
    </View>
  );
};
