import { useRouter, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
  type AccessibilityActionEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Scrim } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { useSpotlight } from '@/features/spotlight/context';
import { useT, type TranslationKey } from '@/i18n';
import { PRESS_RIPPLE, tokenHex } from '@/theme/tokens';

import { AccountSheet, useSyncWords } from './AccountSheet';
import { BellIcon, CloudSyncIcon, GearIcon, LogOutIcon, ShieldIcon } from './icons';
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

/** The gear and the entries' glyphs: ink-300, quiet. */
const GLYPH = tokenHex('--ink-300');

/** Sign out's glyph, the red of its `text-red-400` label. */
const SIGN_OUT = tokenHex('--red-400');

/** Every entry's press feedback on Android. */
const RIPPLE = { color: PRESS_RIPPLE };

/**
 * A tab's overflow menu (the gear at the end of its `TabHeader` row) — a
 * dropdown hanging under it. It holds settings and the low-traffic pages that
 * used to spend room in the row or a whole tab (WhatsApp-style kebab): add here
 * instead of widening the row or the tab bar. Sync, the plan, the beta program
 * and a local lifter's "Create a free account" are ONE entry, Account & sync,
 * whose sheet holds them (`AccountSheet`, owner's call 2026-12-03: none was
 * worth a row of its own); under its name, where sync stands in words — the
 * text equivalent of the tab bar's line (`SyncLine`). Search left the menu the
 * same day: the pull at the top of a tab opens it, and for a screen reader the
 * gear itself carries a Search action.
 */
export const HeaderMenu = () => {
  const router = useRouter();
  const t = useT();
  const { signOut, isLocalOnly } = useAuth();
  const syncWords = useSyncWords();
  const spotlight = useSpotlight();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const trigger = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState(false);
  // The sheet waiting for the dropdown to be gone (iOS).
  const [after, setAfter] = useState(false);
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

  // The sheet: iOS cannot present it while the dropdown's own Modal is still
  // leaving, so it waits for `onDismiss` there; Android stacks them.
  const openAccount = () => {
    close();
    if (Platform.OS === 'ios') setAfter(true);
    else setAccount(true);
  };
  const onDismiss = () => {
    if (after) setAccount(true);
    setAfter(false);
  };

  // A screen reader cannot pull at the top of a tab: the gear carries Search as
  // an action, only where the tab shell provides the spotlight.
  const actions = spotlight ? [{ name: 'search', label: t('menu.search') }] : undefined;
  const onAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'search') spotlight?.open();
  };

  const entries: Entry[] = [
    {
      key: 'menu.settings',
      Icon: GearIcon,
      label: t('menu.settings'),
      onPress: () => go('/profile'),
    },
    {
      key: 'menu.account',
      Icon: CloudSyncIcon,
      label: t('menu.account'),
      // Never colour alone: the line over the tabs is the glance, this is the word.
      detail: syncWords,
      onPress: openAccount,
    },
    {
      key: 'menu.notifications',
      Icon: BellIcon,
      label: t('menu.notifications'),
      onPress: () => go('/notifications'),
    },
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
        accessibilityActions={actions}
        onAccessibilityAction={onAction}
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
              {isLocalOnly ? null : (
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
      <AccountSheet visible={account} onClose={() => setAccount(false)} />
    </>
  );
};
