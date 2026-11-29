import { type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { tokenHex } from '@/theme/tokens';

const TAB_BAR = {
  active: tokenHex('--brand'),
  // ink-400: an idle tab's icon and label still read 5.5:1 on the bar.
  inactive: tokenHex('--ink-400'),
};

/** `pt-2`: the room above and below the tabs, which a tab's target reaches into. */
const ROW_PAD = 7;

/**
 * The docked navigation bar (Material's navigation bar, iOS's tab bar): full
 * width along the bottom, a solid surface with a hairline over the content and
 * the safe-area inset under it. It is IN the layout — the tab navigator stacks
 * a bar that is not absolute under its screens — so a tab's content ends at
 * its top edge: nothing reserves room for it, and it never hides. The floating
 * pill it replaced slid away on scroll-down, taking the one control every tab
 * shares away from the thumb, and every tab padded its end with a guess
 * (`pb-32`) to scroll clear of it.
 */
export const TabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();

  return (
    // The row's own bottom room tucks into the inset where there is one (the
    // home indicator, Android's gesture bar), as a native tab bar's does.
    <View
      style={{ paddingBottom: Math.max(insets.bottom, ROW_PAD) }}
      className="border-t border-ink-700 bg-ink-900"
    >
      {/* A tab list, as React Navigation's own bar declares it: a screen reader
          says which of the five a tab is, not only that it is one. */}
      <View accessibilityRole="tablist" className="flex-row px-1.5 pt-2">
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const color = focused ? TAB_BAR.active : TAB_BAR.inactive;
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.title}
              // The bar's own padding joins the target: 44 dp tall at any font scale.
              hitSlop={{ top: ROW_PAD, bottom: ROW_PAD }}
              className="min-h-11 flex-1 items-center justify-center rounded-full py-0.5"
            >
              {options.tabBarIcon?.({ focused, color, size: 20 })}
              <Text
                style={{ color }}
                numberOfLines={1}
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className="mt-0.5 font-sans-medium text-[9px]"
              >
                {options.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
