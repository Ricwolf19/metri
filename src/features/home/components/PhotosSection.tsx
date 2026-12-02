import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { CameraIcon, ChevronRightIcon } from '@/components/icons';
import { Card, PressableScale } from '@/components/ui';
import { CARD_TITLE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/**
 * Home's way into the photo timeline — the one record a number cannot carry.
 * An entry only, never a thumbnail: the photos sit behind the privacy lock.
 */
export const PhotosSection = () => {
  const router = useRouter();
  const t = useT();
  const { brand, muted } = useTheme();

  return (
    <PressableScale onPress={() => router.push('/progress')}>
      <Card className="flex-row items-center">
        <View className="mr-4 h-11 w-11 items-center justify-center rounded-field bg-brand/15">
          <CameraIcon color={brand} size={22} />
        </View>
        <View className="min-w-0 flex-1 pr-2">
          <Text className={CARD_TITLE} numberOfLines={1}>
            {t('home.progress')}
          </Text>
          <Text className="mt-0.5 text-sm text-ink-300" numberOfLines={2}>
            {t('home.progressSub')}
          </Text>
        </View>
        <ChevronRightIcon color={muted} />
      </Card>
    </PressableScale>
  );
};
