import { useRouter, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Scrim } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { useT, type TranslationKey } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE, tokenHex } from '@/theme/tokens';

import { BellIcon, GearIcon, LogOutIcon, ShieldIcon, StarIcon } from './icons';
import type { IconProps } from './icons';
import { menuAnchor } from './menu-anchor';

type Item = {
  key: TranslationKey;
  href: Href;
  Icon: React.ComponentType<IconProps>;
};

/** The gear and the entries' glyphs: ink-300, quiet beside the row's brand flask. */
const GLYPH = tokenHex('--ink-300');

/** Sign out's glyph, the red of its `text-red-400` label. */
const SIGN_OUT = tokenHex('--red-400');

/** Every entry's press feedback on Android. */
const RIPPLE = { color: PRESS_RIPPLE };

/** Overflow entries: settings and the low-traffic pages that used to spend a
 * whole tab (WhatsApp-style kebab). Add here instead of widening the tab bar. */
const ITEMS: Item[] = [
  { key: 'menu.settings', href: '/profile', Icon: GearIcon },
  { key: 'menu.notifications', href: '/notifications', Icon: BellIcon },
  { key: 'menu.premium', href: '/plan', Icon: StarIcon },
  { key: 'menu.legal', href: '/legal', Icon: ShieldIcon },
];

/** A tab's overflow menu (the gear at the end of its `TabHeader` row) — a dropdown hanging under it. */
export const HeaderMenu = () => {
  const { brand } = useTheme();
  const router = useRouter();
  const t = useT();
  const { signOut, tier, isLocalOnly } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const trigger = useRef<View>(null);
  const [open, setOpen] = useState(false);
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
              {ITEMS.map(({ key, href, Icon }, i) => (
                <Pressable
                  key={key}
                  onPress={() => go(href)}
                  accessibilityRole="menuitem"
                  android_ripple={RIPPLE}
                  className={[
                    'flex-row items-center gap-3 px-4 py-3.5',
                    i > 0 ? 'border-t border-ink-800' : '',
                  ].join(' ')}
                >
                  <Icon color={GLYPH} size={18} />
                  <Text className="pr-6 text-base text-ink-100">
                    {key === 'menu.premium' ? `${t(key)} · ${t(`plan.tier.${tier}`)}` : t(key)}
                  </Text>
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
                  <Text className="pr-6 text-base text-ink-100">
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
    </>
  );
};
