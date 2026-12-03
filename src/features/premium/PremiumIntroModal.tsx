import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';

import { StarIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { SYNC_PAUSED } from '@/features/sync/paused';
import { useT } from '@/i18n';
import { settings } from '@/lib/storage';
import { useTheme } from '@/theme/theme-context';

/**
 * Whether the intro is due: an account without Premium that has not seen it.
 * The same rule tells the update popup a one-time notice is up, so it waits.
 */
export const premiumIntroDue = ({
  signedIn,
  hasServerAccount,
  isPremium,
}: {
  signedIn: boolean;
  hasServerAccount: boolean;
  isPremium: boolean;
}): boolean => signedIn && hasServerAccount && !isPremium && !settings.hasSeenPremiumIntro();

/**
 * One-time full-screen intro shown to non-premium users after sign-in/up: what
 * stays free, what premium adds, and that their data is never held hostage.
 */
export const PremiumIntroModal = () => {
  const t = useT();
  const router = useRouter();
  const { brandContrast } = useTheme();
  const { user, isPremium, hasServerAccount } = useAuth();
  const [visible, setVisible] = useState(() =>
    premiumIntroDue({ signedIn: !!user, hasServerAccount, isPremium }),
  );

  const close = () => {
    settings.setPremiumIntroSeen(true);
    setVisible(false);
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={close}>
      {/* Scrolls, the actions at the foot of a page that fits: at a large font
          scale the copy outgrew the screen and pushed the buttons off it. */}
      <ScrollView
        testID="premium-intro-page"
        className="flex-1 bg-ink-900"
        contentContainerClassName="grow justify-between px-6 pb-10 pt-24"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <View className="items-center">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-brand">
            <StarIcon color={brandContrast} size={30} />
          </View>
          <Text className="mt-5 text-center text-2xl font-sans-bold text-ink-50">
            {t('premium.introTitle')}
          </Text>
          <Text className="mt-3 text-center text-base leading-7 text-ink-200">
            {t('premium.introBody')}
          </Text>
          {SYNC_PAUSED ? (
            <Text className="mt-3 text-center text-sm leading-6 text-ink-300">
              {t('sync.pausedNote')}
            </Text>
          ) : null}
        </View>
        <View className="mt-8 gap-2">
          <Button
            label={t('premium.introSeeMore')}
            variant="brand"
            onPress={() => {
              close();
              router.push('/plan');
            }}
          />
          <Button label={t('premium.introDismiss')} variant="ghost" onPress={close} />
        </View>
      </ScrollView>
    </Modal>
  );
};
