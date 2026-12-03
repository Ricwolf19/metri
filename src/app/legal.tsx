import { useRouter } from 'expo-router';

import { TopBar } from '@/components/TopBar';
import { Button, Screen } from '@/components/ui';
import { DocBody } from '@/features/docs/DocBody';
import { docSections } from '@/features/docs/doc-sections';
import { getLegal } from '@/features/legal/content';
import { useI18n } from '@/i18n';

const Legal = () => {
  const { t, locale } = useI18n();
  const router = useRouter();

  return (
    <Screen
      scroll
      contentClassName="px-5 pb-12"
      header={<TopBar showBack title={t('legal.title')} />}
      footer={
        <Button
          label={t('common.continue')}
          variant="brand"
          fullWidth
          onPress={() => router.back()}
        />
      }
    >
      {/* Long: it mounts after the push and shows in one piece, as a guide does (`DocBody`).
          One subject, so the page is its container: a card around it only took room, and put
          its tables' cards inside a card (owner's call, 2026-12-03). */}
      <DocBody pieces={docSections(getLegal(locale))} />
    </Screen>
  );
};

export default Legal;
