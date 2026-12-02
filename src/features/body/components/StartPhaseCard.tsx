import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { BODY_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';

/**
 * The way into a phase while none is running, at the top of the Nutrition tab (owner's
 * call, 2026-12-02): every target the tab reads its day against comes from one, so it
 * leads until there is one. Its title is a heading, so a screen reader can jump to it.
 */
export const StartPhaseCard = () => {
  const t = useT();
  const router = useRouter();
  return (
    <Card className="mt-2">
      <Text accessibilityRole="header" className="text-lg font-sans-bold text-ink-50">
        {t('goal.emptyTitle')}
      </Text>
      <Text className={`mt-1 ${BODY_TEXT}`}>{t('goal.emptyBody')}</Text>
      <View className="mt-4">
        <Button label={t('goal.setUp')} variant="brand" onPress={() => router.push('/body/goal')} />
      </View>
    </Card>
  );
};
