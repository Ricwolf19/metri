import { useRouter, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Scrim } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { useSpotlight } from '@/features/spotlight/context';
import { SYNC_STATE_KEY } from '@/features/sync/sync-signal';
import { SyncPanel } from '@/features/sync/SyncPanel';
import { useSyncState } from '@/features/sync/useSyncState';
import { useT, type TranslationKey } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE, tokenHex } from '@/theme/tokens';

import {
  BellIcon,
  CloudSyncIcon,
  FlaskIcon,
  GearIcon,
  LogOutIcon,
  SearchIcon,
  ShieldIcon,
  StarIcon,
} from './icons';
import type { IconProps } from './icons';
import { menuAnchor } from './menu-anchor';

/** One row of the dropdown: its glyph, its name and, under it, where it stands. */
type Entry = {
  key: TranslationKey;
  Icon: React.ComponentType<IconProps>;
  label: string;
  detail?: string;
  onPress: () => void;
};

/** The sheets an entry opens over the screen, rather than a screen it pushes. */
type MenuSheet = 'sync' | 'search';

/** The gear and the entries' glyphs: ink-300, quiet. */
const GLYPH = tokenHex('--ink-300');

/** Sign out's glyph, the red of its `text-red-400` label. */
const SIGN_OUT = tokenHex('--red-400');

/** Every entry's press feedback on Android. */
const RIPPLE = { color: PRESS_RIPPLE };

/** "paused for maintenance" → "Paused for maintenance": a state read on a line of its own. */
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A tab's overflow menu (the gear at the end of its `TabHeader` row) — a
 * dropdown hanging under it. It holds settings and the low-traffic pages that
 * used to spend room in the row or a whole tab (WhatsApp-style kebab): add here
 * instead of widening the row or the tab bar. Sync lives here as a row that says
 * where it stands and opens its panel (owner's call, 2026-12-02: the avatar
 * button it replaces took the row's room; the tab bar's line is the glance,
 * `SyncLine`), and so does the beta program the row's flask used to open.
 */
export const HeaderMenu = () => {
  const { brand } = useTheme();
  const router = useRouter();
  const t = useT();
  const { signOut, tier, isLocalOnly } = useAuth();
  const syncState = useSyncState();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const trigger = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const spotlight = useSpotlight();
  const [syncPanel, setSyncPanel] = useState(false);
  // The sheet an entry opens, waiting for the dropdown to be gone (iOS).
  const [after, setAfter] = useState<MenuSheet | null>(null);
  // Kept after closing, so the dropdown fades out where it hung.
  const [anchor, setAnchor] = useState(() =>
    menuAnchor({ x: 0, y: 0, width: 0, height: 0 }, width, insets.top),
  );
  const close = () => setOpen(false);

  // The row scrolls with the page: the dropdown hangs where the gear is NOW.
  const show = () => {
    const node = trigger.current;
    if (!node) {
      setOpen(true);
      return;
    }
    node.measureInWindow((x, y, w, h) => {
      setAnchor(menuAnchor({ x, y, width: w, height: h }, width, insets.top));
      setOpen(true);
    });
  };

  const go = (href: Href) => {
    close();
    router.push(href);
  };

  // A sheet opened from an entry: iOS cannot present it while the dropdown's own
  // Modal is still leaving, so it waits for `onDismiss` there; Android stacks them.
  const openSheet = (sheet: MenuSheet) => {
    if (sheet === 'sync') setSyncPanel(true);
    else spotlight?.open();
  };
  const closeThen = (sheet: MenuSheet) => {
    close();
    if (Platform.OS === 'ios') setAfter(sheet);
    else openSheet(sheet);
  };
  const onDismiss = () => {
    if (after) openSheet(after);
    setAfter(null);
  };

  const entries: Entry[] = [
    // The spotlight, for whoever does not pull at the top of a tab (a screen
    // reader cannot): only where the tab shell provides it.
    ...(spotlight
      ? [
          {
            key: 'menu.search' as const,
            Icon: SearchIcon,
            label: t('menu.search'),
            onPress: () => closeThen('search'),
          },
        ]
      : []),
    {
      key: 'menu.settings',
      Icon: GearIcon,
      label: t('menu.settings'),
      onPress: () => go('/profile'),
    },
    {
      key: 'menu.sync',
      Icon: CloudSyncIcon,
      label: t('menu.sync'),
      // Never colour alone: the line over the tabs is the glance, this is the word.
      detail: upperFirst(t(SYNC_STATE_KEY[syncState])),
      onPress: () => closeThen('sync'),
    },
    {
      key: 'menu.notifications',
      Icon: BellIcon,
      label: t('menu.notifications'),
      onPress: () => go('/notifications'),
    },
    {
      key: 'menu.premium',
      Icon: StarIcon,
      label: `${t('menu.premium')} · ${t(`plan.tier.${tier}`)}`,
      onPress: () => go('/plan'),
    },
    { key: 'beta.title', Icon: FlaskIcon, label: t('beta.title'), onPress: () => go('/beta') },
    { key: 'menu.legal', Icon: ShieldIcon, label: t('menu.legal'), onPress: () => go('/legal') },
  ];

  return (
    <>
      <Pressable
        ref={trigger}
        hitSlop={8}
        onPress={show}
        accessibilityRole="button"
        accessibilityLabel={t('menu.open')}
        className="h-9 w-9 items-center justify-center rounded-full bg-ink-800"
      >
        <GearIcon color={GLYPH} size={18} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        // Edge to edge on every Android, as the window the gear was measured
        // in is: short of the status bar (an Android below 15 without these),
        // the dropdown hung a status bar's height under the gear.
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={close}
        onDismiss={onDismiss}
      >
        {/* Full-screen scrim closes on tap; the dropdown hangs under the gear. */}
        <Scrim depth="light">
          {/* It only routes the tap outside. Left accessible, Pressable's
              default, it grouped the whole dropdown into one element and
              VoiceOver never reached an entry (the dialog's lesson); Back and
              the escape scrub close it for a screen reader. */}
          <Pressable
            className="flex-1"
            onPress={close}
            accessible={false}
            onAccessibilityEscape={close}
          >
            <View
              style={{ marginTop: anchor.top, marginRight: anchor.right }}
              className="self-end overflow-hidden rounded-card border border-ink-700 bg-ink-850"
            >
              {entries.map(({ key, Icon, label, detail, onPress }, i) => (
                <Pressable
                  key={key}
                  onPress={onPress}
                  accessibilityRole="menuitem"
                  android_ripple={RIPPLE}
                  className={[
                    'flex-row items-center gap-3 px-4 py-3.5',
                    i > 0 ? 'border-t border-ink-800' : '',
                  ].join(' ')}
                >
                  <Icon color={GLYPH} size={18} />
                  <View className="shrink pr-6">
                    <Text className="text-base text-ink-50">{label}</Text>
                    {detail ? <Text className="mt-0.5 text-sm text-ink-300">{detail}</Text> : null}
                  </View>
                </Pressable>
              ))}
              {isLocalOnly ? (
                <Pressable
                  onPress={() => go('/(auth)/sign-up')}
                  accessibilityRole="menuitem"
                  android_ripple={RIPPLE}
                  className="flex-row items-center gap-3 border-t border-ink-800 px-4 py-3.5"
                >
                  <StarIcon color={brand} size={18} />
                  <Text className="pr-6 text-base text-ink-50">
                    {t('profile.createAccountCta')}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => {
                    close();
                    signOut();
                    router.replace('/(auth)/sign-in');
                  }}
                  accessibilityRole="menuitem"
                  android_ripple={RIPPLE}
                  className="flex-row items-center gap-3 border-t border-ink-800 px-4 py-3.5"
                >
                  <LogOutIcon color={SIGN_OUT} size={18} />
                  <Text className="pr-6 text-base text-red-400">{t('profile.signOut')}</Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        </Scrim>
      </Modal>
      <SyncPanel visible={syncPanel} onClose={() => setSyncPanel(false)} />
    </>
  );
};
