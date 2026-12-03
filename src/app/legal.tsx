import { useRouter } from 'expo-router';

import { TopBar } from '@/components/TopBar';
import { Button, Card, Screen } from '@/components/ui';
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
      {/* Long: it mounts after the push and shows in one piece, as a guide does (`DocBody`). */}
      <Card>
        <DocBody pieces={docSections(getLegal(locale))} />
      </Card>
    </Screen>
  );
};

export default Legal;
