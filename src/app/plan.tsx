import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { CheckIcon, StarIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import { Button, Card, Screen } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import type { Tier } from '@/features/auth/entitlements';
import { DataCard } from '@/features/plan/DataCard';
import { BodyReportCard } from '@/features/print/BodyReportCard';
import { SyncPausedNote } from '@/features/sync/SyncPausedNote';
import { useT, type TranslationKey } from '@/i18n';
import { WEB_URL } from '@/lib/env';
import { openExternal } from '@/lib/open-external';
import { useTheme } from '@/theme/theme-context';

const CONTACT_EMAIL = 'rhtc19@gmail.com';

const TIER_BULLETS: Record<Tier, TranslationKey[]> = {
  local: [
    'plan.bulletAllFree',
    'plan.bulletExportImport',
    'plan.bulletDeviceOnly',
    'plan.bulletNoBackup',
  ],
  free: ['plan.bulletSecurity', 'plan.bulletWebPerks'],
  premium: ['plan.bulletSync', 'plan.bulletDevices', 'plan.bulletFuture'],
};

const TIER_LABEL: Record<Tier, TranslationKey> = {
  local: 'plan.tier.local',
  free: 'plan.tier.free',
  premium: 'plan.tier.premium',
};

const TierCard = ({ cardTier, current }: { cardTier: Tier; current: boolean }) => {
  const t = useT();
  const { brand } = useTheme();
  return (
    <Card className={current ? 'border-brand/40 bg-brand/10' : undefined}>
      <View className="flex-row items-center justify-between">
        <Text className="min-w-0 flex-1 pr-3 text-base font-sans-semibold text-ink-50">
          {t(TIER_LABEL[cardTier])}
        </Text>
        {current ? (
          <View className="shrink-0 rounded-full bg-brand/15 px-2.5 py-1">
            <Text className="font-mono-medium text-[10px] uppercase tracking-wider text-brand">
              {t('plan.currentBadge')}
            </Text>
          </View>
        ) : null}
      </View>
      <View className="mt-3 gap-2">
        {TIER_BULLETS[cardTier].map((key) => (
          <View key={key} className="flex-row items-start gap-2">
            <CheckIcon color={brand} size={14} />
            <Text className="flex-1 text-sm leading-5 text-ink-300">{t(key)}</Text>
          </View>
        ))}
      </View>
      {/* The plan stays on offer; its sync is paused for maintenance (`paused.ts`). */}
      {cardTier === 'premium' ? <SyncPausedNote className="mt-3" /> : null}
    </Card>
  );
};

/** Plan hub: current tier, what each tier adds, the full backup and the body report.
 * Export and import are unconditional — no account, no tier. The user's data is never held
 * hostage; sync is the only paid capability (@see entitlements.ts). Training and food each
 * carry their own import, export and AI prompt at the end of their tabs. */
const Plan = () => {
  const t = useT();
  const { brand } = useTheme();
  const router = useRouter();
  const { user, tier, isPremium } = useAuth();

  return (
    <Screen
      scroll
      contentClassName="px-5 pb-12"
      header={
        <TopBar
          showBack
          title={t('plan.title')}
          subtitle={t('plan.currentTier', { tier: t(TIER_LABEL[tier]) })}
        />
      }
      footer={
        <Button
          label={t('common.continue')}
          variant="brand"
          fullWidth
          onPress={() => router.back()}
        />
      }
    >
      {/* Tiers, current first-class */}
      <View className="gap-3">
        <TierCard cardTier="local" current={tier === 'local'} />
        <TierCard cardTier="free" current={tier === 'free'} />
        <TierCard cardTier="premium" current={tier === 'premium'} />
      </View>

      {/* The full backup — the "your data is never held hostage" tool — and the body report */}
      <Text className="mb-2 mt-8 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('plan.dataTitle')}
      </Text>
      <View className="gap-3">
        <DataCard userId={user?.id ?? ''} />
        {user ? <BodyReportCard userId={user.id} sex={user.sex ?? null} /> : null}
      </View>

      {/* How to get Premium (beta: manual grant) */}
      {isPremium ? null : (
        <>
          <Text className="mb-2 mt-8 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
            {t('premium.howTitle')}
          </Text>
          <Card>
            <View className="mb-3 flex-row items-center gap-2">
              <StarIcon color={brand} size={16} />
              <Text className="shrink text-base font-sans-semibold text-ink-50">
                {t('premium.title')}
              </Text>
            </View>
            <Text className="text-sm leading-6 text-ink-300">{t('premium.howBody')}</Text>
            <View className="mt-4 gap-2">
              <Button
                label={t('premium.contactCta')}
                variant="secondary"
                onPress={() => openExternal(`mailto:${CONTACT_EMAIL}?subject=Metri%20Premium`)}
              />
              <Button
                label={t('premium.webCta')}
                variant="ghost"
                onPress={() => openExternal(WEB_URL)}
              />
            </View>
          </Card>
        </>
      )}

      <Text className="mt-6 text-center text-xs leading-5 text-ink-500">
        {t('premium.betaBody')}
      </Text>
    </Screen>
  );
};

export default Plan;
