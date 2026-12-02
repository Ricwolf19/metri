import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Text, View } from 'react-native';

import { FlaskIcon, MailIcon, ShieldIcon, StarIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { useT } from '@/i18n';
import { settings } from '@/lib/storage';

import { ANNOUNCEMENTS, type Announcement, type AnnouncementKind } from './data';

/** The glyph of each kind of announcement — the modal's, and its card's on Home. */
export const ANNOUNCEMENT_ICON: Record<AnnouncementKind, typeof FlaskIcon> = {
  info: FlaskIcon,
  promo: StarIcon,
  warning: ShieldIcon,
  maintenance: MailIcon,
};

/**
 * The announcement the modal opens on, if any: the first one not dismissed. The
 * same rule tells the update popup a one-time notice is up, so it waits.
 */
export const nextAnnouncement = (): Announcement | null => {
  const dismissed = settings.getDismissedAnnouncements();
  return ANNOUNCEMENTS.find((a) => !dismissed.includes(a.id)) ?? null;
};

/**
 * Shows the first undismissed announcement as a one-time full-screen notice
 * after sign-in/up (mounted on Home, next to the premium intro). Dismissals are
 * per-announcement id in MMKV, so a new id — e.g. a new release's beta note —
 * resurfaces on the next launch. The menu's Beta program stays as the permanent entry,
 * and Home's carousel keeps a card of every announcement shipped.
 */
export const AnnouncementModal = () => {
  const t = useT();
  const router = useRouter();
  const [current, setCurrent] = useState(nextAnnouncement);

  if (!current) return null;
  const Icon = ANNOUNCEMENT_ICON[current.kind];

  const close = () => {
    settings.addDismissedAnnouncement(current.id);
    setCurrent(null);
  };

  return (
    <Modal visible animationType="fade" onRequestClose={close}>
      <View className="flex-1 justify-between bg-ink-900 px-6 pb-10 pt-24">
        <View className="items-center">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-brand">
            <Icon color="#08090d" size={30} />
          </View>
          <Text className="mt-5 text-center text-2xl font-sans-bold text-ink-50">
            {t(current.titleKey)}
          </Text>
          <Text className="mt-3 text-center text-base leading-7 text-ink-200">
            {t(current.bodyKey)}
          </Text>
        </View>
        <View className="gap-2">
          {current.href ? (
            <Button
              label={t('ann.seeMore')}
              variant="brand"
              onPress={() => {
                const href = current.href!;
                close();
                router.push(href);
              }}
            />
          ) : null}
          <Button label={t('ann.dismiss')} variant="ghost" onPress={close} />
        </View>
      </View>
    </Modal>
  );
};
