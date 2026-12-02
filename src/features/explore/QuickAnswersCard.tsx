import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { ChevronRightIcon, HelpIcon } from '@/components/icons';
import { Card, PressableScale } from '@/components/ui';
import { CARD_TITLE, LEAD_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/**
 * The knowledge base's first entry: the quick answers (`/faq` — the sync line,
 * the plans, the web and the app, feedback). Their glyph sat in every tab's
 * header until 2026-12-01, when the header's book took its place and opened
 * this screen instead, so the answers stay one tap further in, never lost.
 */
export const QuickAnswersCard = () => {
  const t = useT();
  const router = useRouter();
  const { brand, muted } = useTheme();
  return (
    <PressableScale onPress={() => router.push('/faq')}>
      <Card className="flex-row items-center">
        <View className="mr-4 h-11 w-11 items-center justify-center rounded-field bg-brand/15">
          <HelpIcon color={brand} size={20} />
        </View>
        <View className="min-w-0 flex-1 pr-2">
          <Text className={CARD_TITLE}>{t('faq.title')}</Text>
          <Text className={`mt-0.5 ${LEAD_TEXT}`}>{t('explore.faqBody')}</Text>
        </View>
        <ChevronRightIcon color={muted} size={18} />
      </Card>
    </PressableScale>
  );
};
