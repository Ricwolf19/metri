import { Text, View } from 'react-native';

import { DownloadIcon, FlaskIcon, GithubIcon, MailIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import { Button, Card, Screen, SectionLabel, TextLink } from '@/components/ui';
import { betaLinks, downloadPageUrl } from '@/features/beta/links';
import { SYNC_PAUSED } from '@/features/sync/paused';
import { useRouter } from 'expo-router';
import { useI18n } from '@/i18n';
import { APP_VERSION } from '@/lib/env';
import { openExternal } from '@/lib/open-external';
import { useTheme } from '@/theme/theme-context';

const Bullet = ({ text }: { text: string }) => (
  <View className="flex-row items-start gap-3">
    <View className="mt-2 h-1.5 w-1.5 rounded-full bg-brand" />
    <Text className="flex-1 text-sm leading-6 text-ink-300">{text}</Text>
  </View>
);

const Step = ({ n, text }: { n: number; text: string }) => (
  <View className="flex-row items-start gap-3">
    <View className="mt-0.5 h-6 w-6 items-center justify-center rounded-full bg-brand/15">
      <Text className="font-mono-medium text-xs text-brand">{n}</Text>
    </View>
    <Text className="flex-1 text-sm leading-6 text-ink-300">{text}</Text>
  </View>
);

/**
 * Support screen for beta testers: which version they run, why some updates
 * arrive on their own and others need a manual APK, and where to get it.
 * Reached from the Home banner and from Profile.
 */
const Beta = () => {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { brand } = useTheme();

  // The system browser, not an in-app one: the APK link is a file download.

  return (
    <Screen
      scroll
      contentClassName="px-5 pb-12"
      header={<TopBar showBack title={t('beta.title')} />}
      footer={
        <Button
          label={t('common.continue')}
          variant="brand"
          fullWidth
          onPress={() => router.back()}
        />
      }
    >
      {/* Which build am I on */}
      <Card className="items-center border-brand/30 bg-brand/10">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-brand">
          <FlaskIcon color="#08090d" size={26} />
        </View>
        <View className="mt-3 rounded-full border border-brand/40 px-2 py-0.5">
          <Text className="font-mono-medium text-xs uppercase tracking-wider text-brand">
            {t('beta.badge')}
          </Text>
        </View>
        <Text className="mt-3 text-lg font-sans-bold text-ink-50">
          {t('beta.version', { version: APP_VERSION })}
        </Text>
        {/* A browser link, never a fetch: local users stay off the network. */}
        <TextLink
          label={t('release.getLatest')}
          center
          className="mt-1.5"
          onPress={() => openExternal(downloadPageUrl(locale))}
        />
        <Text className="mt-2 text-center text-sm leading-6 text-ink-300">
          {t('beta.introBody')}
        </Text>
      </Card>

      {/* Automatic vs manual updates */}
      <SectionLabel label={t('beta.updatesTitle')} />
      <Card className="gap-3">
        <Bullet text={t('beta.updatesAuto')} />
        <Bullet text={t('beta.updatesManual')} />
      </Card>

      {/* Manual install walkthrough */}
      <SectionLabel label={t('beta.installTitle')} />
      <Card className="gap-4">
        <Step n={1} text={t('beta.installStep1')} />
        <Step n={2} text={t('beta.installStep2')} />
        <Step n={3} text={t('beta.installStep3')} />
        <Step n={4} text={t('beta.installStep4')} />
        <Text className="border-t border-ink-600 pt-4 text-xs leading-5 text-ink-400">
          {t(SYNC_PAUSED ? 'beta.installNotePaused' : 'beta.installNote')}
        </Text>
      </Card>

      <View className="mt-4 gap-2">
        <Button
          label={t('beta.apkCta')}
          variant="secondary"
          leftIcon={<DownloadIcon color={brand} size={18} />}
          onPress={() => openExternal(downloadPageUrl(locale))}
        />
        <Button
          label={t('beta.releasesCta')}
          variant="secondary"
          leftIcon={<GithubIcon color={brand} size={18} />}
          onPress={() => openExternal(betaLinks.releases)}
        />
      </View>

      {/* How we announce a build that needs a manual install */}
      <Card className="mt-7 bg-ink-850">
        <View className="flex-row items-center gap-2">
          <MailIcon color={brand} size={16} />
          <Text className="shrink font-mono-medium text-xs uppercase tracking-wider text-brand">
            {t('beta.notifyTitle')}
          </Text>
        </View>
        <Text className="mt-1.5 text-sm leading-6 text-ink-300">{t('beta.notifyBody')}</Text>
      </Card>
    </Screen>
  );
};

export default Beta;
