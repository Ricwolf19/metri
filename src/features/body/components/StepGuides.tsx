import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { BookIcon, ChevronRightIcon } from '@/components/icons';
import { Card } from '@/components/ui';
import { HINT_TEXT, ITEM_TITLE } from '@/components/ui/typography';
import { getDocById } from '@/features/docs';
import { useI18n, useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE } from '@/theme/tokens';

const RIPPLE = { color: PRESS_RIPPLE };

/**
 * "Questions about this step?": the guides that answer the doubts a step raises
 * (`stepGuides`), each by its knowledge-base title and one-line description, opening the
 * guide. An id the knowledge base lacks is skipped rather than drawn as an empty row.
 */
export const StepGuides = ({ ids }: { ids: readonly string[] }) => {
  const t = useT();
  const { locale } = useI18n();
  const router = useRouter();
  const { muted } = useTheme();
  const docs = ids.flatMap((id) => getDocById(locale, id) ?? []);
  if (docs.length === 0) return null;

  return (
    <View className="mt-8">
      <Text className={ITEM_TITLE}>{t('goal.guidesTitle')}</Text>
      <Text className={`mb-2 mt-0.5 ${HINT_TEXT}`}>{t('goal.guidesHint')}</Text>
      <Card padded={false} className="px-4 py-1">
        {docs.map((doc, i) => (
          <Pressable
            key={doc.id}
            onPress={() => router.push({ pathname: '/docs/[id]', params: { id: doc.id } })}
            android_ripple={RIPPLE}
            accessibilityRole="button"
            accessibilityLabel={`${doc.title}. ${doc.description}`}
            className={[
              'min-h-11 flex-row items-center gap-3 py-3',
              i > 0 ? 'border-t border-ink-700' : '',
            ].join(' ')}
          >
            <BookIcon color={muted} size={18} />
            <View className="min-w-0 flex-1">
              <Text className="text-sm font-sans-semibold leading-5 text-ink-50">{doc.title}</Text>
              <Text numberOfLines={2} className={`mt-0.5 ${HINT_TEXT}`}>
                {doc.description}
              </Text>
            </View>
            <ChevronRightIcon color={muted} size={16} />
          </Pressable>
        ))}
      </Card>
    </View>
  );
};
