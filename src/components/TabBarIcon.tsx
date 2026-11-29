import { useEffect, type ComponentType } from 'react';
import type { ColorValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { type IconProps } from '@/components/icons';
import { tokenRgba } from '@/theme/tokens';

/** The pill behind the active tab's icon: brand at 13 %. */
const PILL = tokenRgba('--brand', 0.13);

/**
 * A tab's icon in the docked `TabBar`, WhatsApp-style: a rounded pill behind
 * the active one, which pops in as the tab is chosen. The bar hands it the
 * colour (active or idle) through the navigator's `tabBarIcon`.
 */
const TabBarIcon = ({
  Icon,
  color,
  focused,
}: {
  Icon: ComponentType<IconProps>;
  color: string;
  focused: boolean;
}) => {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (!focused) return;
    pop.value = 0.92;
    pop.value = withTiming(1, { duration: 180 });
  }, [focused, pop]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View
      // Inline borderRadius so the active highlight can never render square.
      style={[
        {
          borderRadius: 9999,
          backgroundColor: focused ? PILL : 'transparent',
        },
        anim,
      ]}
      className="h-8 w-16 items-center justify-center"
    >
      <Icon color={color} size={20} strokeWidth={focused ? 2.4 : 2} />
    </Animated.View>
  );
};

/**
 * The navigator's `tabBarIcon` option for `Icon`, one line per tab in the
 * layout. The option types its colour as any `ColorValue`; the docked
 * `TabBar` always hands it a hex string, which the icon set takes.
 */
export const tabIcon = (Icon: ComponentType<IconProps>) => {
  const TabIcon = ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <TabBarIcon Icon={Icon} color={color as string} focused={focused} />
  );
  return TabIcon;
};
