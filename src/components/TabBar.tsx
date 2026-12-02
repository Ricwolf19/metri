import { type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { SyncLine } from '@/features/sync/SyncLine';
import { tokenHex } from '@/theme/tokens';

const TAB_BAR = {
  active: tokenHex('--brand'),
  // ink-400: an idle tab's icon and label still read 5.5:1 on the bar.
  inactive: tokenHex('--ink-400'),
};

/** `pt-2`: the room above and below the tabs, which a tab's target reaches into. */
const ROW_PAD = 7;

/**
 * How far a label may shrink to stay on one line. The longest is Spanish "Nutrición": 52.7 dp
 * of Geist Medium at 12, 68.5 dp at the 1.3 control cap, in the 87.4 dp a 360 dp bar gives each
 * of four tabs ((360 − 2 × 5.25) / 4): it fits there whole, and on a narrower window (a larger
 * display size, split screen) it shrinks before it would clip, to 0.85 at most — a 243 dp bar.
 * iOS holds that floor; Android shrinks as far as it has to.
 */
const LABEL_MIN_SCALE = 0.85;

/**
 * The docked navigation bar (Material's navigation bar, iOS's tab bar): full
 * width along the bottom, a solid surface with a hairline over the content and
 * the safe-area inset under it. It is IN the layout — the tab navigator stacks
 * a bar that is not absolute under its screens — so a tab's content ends at
 * its top edge: nothing reserves room for it, and it never hides. The floating
 * pill it replaced slid away on scroll-down, taking the one control every tab
 * shares away from the thumb, and every tab padded its end with a guess
 * (`pb-32`) to scroll clear of it. Its hairline doubles as cloud sync's signal
 * (`SyncLine`): a sweep while a cycle runs, red after a failure, bare otherwise.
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
      <SyncLine />
      {/* A tab list, as React Navigation's own bar declares it: a screen reader
          says which of the four a tab is, not only that it is one. */}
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
              // The bar's own padding joins the target. The tab is the 44 dp floor at
              // any font scale, so the bar never grows with the text: icon 20 + 1.75 +
              // the label's line (1.3 em of Geist, 20.3 dp at the cap) is 42 dp at
              // most — which is why the tab has no padding of its own.
              hitSlop={{ top: ROW_PAD, bottom: ROW_PAD }}
              className="min-h-11 flex-1 items-center justify-center rounded-full"
            >
              {options.tabBarIcon?.({ focused, color, size: 20 })}
              {/* Material's 12 sp label (9 px sat under every platform's floor). */}
              <Text
                style={{ color }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={LABEL_MIN_SCALE}
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className="mt-0.5 font-sans-medium text-[12px]"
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
