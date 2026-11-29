import { Redirect, Tabs, useRouter } from 'expo-router';
import { type BottomTabBarProps } from 'expo-router/tabs';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useEffect, useRef, type ComponentType } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppleIcon,
  CompassIcon,
  DumbbellIcon,
  HomeIcon,
  MetriIcon,
  type IconProps,
} from '@/components/icons';
import { useDialog } from '@/components/ui';
import { ScrollVisibilityProvider, useScrollVisibility } from '@/components/ui/scroll-visibility';
import { useAuth } from '@/features/auth/auth-context';
import { useCalendarSync } from '@/features/calendar/useCalendarSync';
import { useQuickActions } from '@/features/quick-actions/useQuickActions';
import { closeSession } from '@/features/training/close-session';
import { isReopened } from '@/features/training/session-end';
import { activeWorkoutQuery } from '@/features/training/session.repo';
import { useAutoAdherence } from '@/features/training/useAutoAdherence';
import { useRetiredBadgeNotes } from '@/features/training/useRetiredBadgeNotes';
import { SpotlightProvider } from '@/features/spotlight/SpotlightProvider';
import { useAutoSync } from '@/features/sync/useAutoSync';
import { useWidgetSync } from '@/features/widget/useWidgetSync';
import { useT } from '@/i18n';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { tokenHex, tokenRgba } from '@/theme/tokens';

const TAB_BAR = {
  active: tokenHex('--brand'),
  // ink-400: an idle tab's icon and label still read 5.5:1 on the bar.
  inactive: tokenHex('--ink-400'),
  pill: tokenRgba('--brand', 0.13),
};

/** WhatsApp-style icon: a rounded pill behind the active tab's icon. */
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
          backgroundColor: focused ? TAB_BAR.pill : 'transparent',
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
 * Floating Uber-style pill bar: detached from the screen edges, rounded, with
 * its own shadow. Rides the shared scroll-visibility value — slides off-screen
 * on scroll-down, back on scroll-up (same gesture that reveals the header).
 */
const FloatingTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();
  const vis = useScrollVisibility();
  const shown = vis?.shown;
  const bar = TAB_BAR;

  const anim = useAnimatedStyle(() => {
    const v = shown ? shown.value : 1;
    return { transform: [{ translateY: interpolate(v, [0, 1], [insets.bottom + 120, 0]) }] };
  }, [shown, insets.bottom]);

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: insets.bottom + 8,
          shadowColor: '#000',
          shadowOpacity: 0.45,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 16,
        },
        anim,
      ]}
      className="flex-row rounded-full border border-ink-700/60 bg-ink-850/95 px-1.5 py-2"
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const color = focused ? bar.active : bar.inactive;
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
            hitSlop={{ top: 8, bottom: 8 }}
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
    </Animated.View>
  );
};

const TabsLayout = () => {
  const { isReady, isAuthenticated, user } = useAuth();
  const t = useT();

  const router = useRouter();
  const dialog = useDialog();

  // Premium: sync training data on foreground (no-op for free users).
  useAutoSync();
  // Fill the calendar from the schedule (passed planned days with nothing
  // logged are missed) before the widget reads it.
  useAutoAdherence(user?.id);
  // Keep the Android home-screen widget fed with fresh local data.
  useWidgetSync();
  // The app icon's long-press shortcuts, only for a lifter who has finished onboarding.
  useQuickActions(isReady && isAuthenticated && !!user?.onboardedAt);
  // The opt-in phone-calendar mirror of the plan's training days.
  useCalendarSync(user?.id);
  // Exercise-level badges are retired: what was typed there joins the exercise's note, once.
  useRetiredBadgeNotes(user?.id);

  // Focus mode: an in-progress session owns the app. Fresh (today, <8h) →
  // jump straight into it on launch; stale → ask whether to save or discard.
  const { data: actives } = useLiveQuery(activeWorkoutQuery(user?.id ?? ''), [user?.id]);
  const activeWorkout = actives[0] ?? null;
  const focusHandled = useRef(false);
  useEffect(() => {
    if (!activeWorkout || focusHandled.current) return;
    focusHandled.current = true;
    const ageHours = (Date.now() - activeWorkout.startedAt.getTime()) / 3_600_000;
    if (ageHours > 8) {
      const finish = {
        label: t('training.staleFinish'),
        onPress: () => void closeSession('finish', activeWorkout.id, activeWorkout.userId),
      };
      // Saved, it ends at its last set (`sessionEndAt`), not now. A session
      // reopened from its summary was complete once: it is saved again, never
      // discarded with its sets.
      dialog.show(
        isReopened(activeWorkout)
          ? {
              title: t('training.staleTitle'),
              message: t('training.staleReopenedBody'),
              actions: [{ ...finish, style: 'confirm' }],
            }
          : {
              title: t('training.staleTitle'),
              message: t('training.staleBody'),
              actions: [
                finish,
                {
                  label: t('training.cancelWorkout'),
                  style: 'destructive',
                  onPress: () =>
                    void closeSession('abandon', activeWorkout.id, activeWorkout.userId),
                },
              ],
            },
      );
      return;
    }
    router.push({ pathname: '/training/workout/[id]', params: { id: activeWorkout.id } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkout?.id]);

  if (isReady && !isAuthenticated) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  // First-launch onboarding gate — bounce until the user has set things up.
  if (isReady && isAuthenticated && user && !user.onboardedAt) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <ScrollVisibilityProvider>
      <SpotlightProvider>
        <Tabs
          tabBar={(props) => <FloatingTabBar {...props} />}
          screenOptions={{
            headerShown: false,
            animation: 'shift',
            // Lazy mounting made the user watch each section's first render — the
            // entrance animation plus live queries landing a frame late read as a
            // layout jump. Queries are local SQLite, so mounting all five up
            // front is cheap and every tab opens already settled.
            lazy: false,
            // Inactive tabs stop re-rendering (react-native-screens suspends
            // them) so a tab switch commits one tree, not five. Tried with the
            // global `enableFreeze(true)` on 2026-10-17 and reverted: a cold
            // launch painted nothing after the splash — the cause was every
            // section sitting in an effect-started fade (`FadeInUp`), which is
            // native now. Per-screen only; no `enableFreeze` at the root.
            freezeOnBlur: true,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: t('tab.home'),
              tabBarIcon: (p) => (
                <TabBarIcon Icon={HomeIcon} color={p.color as string} focused={p.focused} />
              ),
            }}
          />
          <Tabs.Screen
            name="training"
            options={{
              title: t('tab.train'),
              tabBarIcon: (p) => (
                <TabBarIcon Icon={DumbbellIcon} color={p.color as string} focused={p.focused} />
              ),
            }}
          />
          <Tabs.Screen
            name="metrics"
            options={{
              title: t('tab.metrics'),
              tabBarIcon: (p) => (
                <TabBarIcon Icon={MetriIcon} color={p.color as string} focused={p.focused} />
              ),
            }}
          />
          <Tabs.Screen
            name="nutrition"
            options={{
              title: t('tab.nutrition'),
              tabBarIcon: (p) => (
                <TabBarIcon Icon={AppleIcon} color={p.color as string} focused={p.focused} />
              ),
            }}
          />
          <Tabs.Screen
            name="explore"
            options={{
              title: t('tab.explore'),
              tabBarIcon: (p) => (
                <TabBarIcon Icon={CompassIcon} color={p.color as string} focused={p.focused} />
              ),
            }}
          />
        </Tabs>
      </SpotlightProvider>
    </ScrollVisibilityProvider>
  );
};

export default TabsLayout;
