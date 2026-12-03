import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { CameraIcon, ChevronRightIcon } from '@/components/icons';
import { PressableScale } from '@/components/ui';
import { CARD_TITLE, LEAD_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/**
 * Home's way into the photo timeline — the one record a number cannot carry.
 * An entry only, never a thumbnail: the photos sit behind the privacy lock.
 * One row, the lone companion of "Your history", so it sits on the page with
 * no card of its own (owner's call, 2026-12-03: a container only where it
 * delimits something).
 */
export const PhotosSection = () => {
  const router = useRouter();
  const t = useT();
  const { brand, muted } = useTheme();

  return (
    <PressableScale
      onPress={() => router.push('/progress')}
      className="min-h-11 flex-row items-center"
    >
      <View className="mr-4 h-11 w-11 items-center justify-center rounded-field bg-brand/15">
        <CameraIcon color={brand} size={22} />
      </View>
      <View className="min-w-0 flex-1 pr-2">
        <Text className={CARD_TITLE} numberOfLines={1}>
          {t('home.progress')}
        </Text>
        <Text className={`mt-0.5 ${LEAD_TEXT}`} numberOfLines={2}>
          {t('home.progressSub')}
        </Text>
      </View>
      <ChevronRightIcon color={muted} />
    </PressableScale>
  );
};
