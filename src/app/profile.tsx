import { useLiveQuery } from '@/db/useLiveQuery';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { ControlledInput, useSaveForm } from '@/components/form';
import { CameraIcon, ChevronRightIcon, LogOutIcon, StarIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import {
  Avatar,
  Button,
  Card,
  Input,
  PressableScale,
  Screen,
  SectionLabel,
  SegmentedControl,
  type Segment,
  Switch,
  useDialog,
  useToast,
  Select,
  TextLink,
  type SelectItem,
} from '@/components/ui';
import { LockGate } from '@/features/app-lock/LockGate';
import { PrivacyLockCard } from '@/features/app-lock/PrivacyLockCard';
import { useAuth } from '@/features/auth/auth-context';
import { RoleBadge } from '@/features/auth/components/RoleBadge';
import { pushProfile } from '@/features/auth/profile-sync';
import { betaLinks, downloadPageUrl } from '@/features/beta/links';
import { replaceAvatar } from '@/features/photos/avatar';
import { UpdateCard } from '@/features/release/components/UpdateCard';
import { useAppUpdate } from '@/features/release/useAppUpdate';
import { SYNC_PAUSED } from '@/features/sync/paused';
import { activeEnrollmentQuery } from '@/features/training/enroll';
import { useSetPrefill } from '@/features/training/useSetPrefill';
import { LOCALES, useI18n, type Locale } from '@/i18n';
import { announce } from '@/lib/announce';
import { APP_VERSION, WEB_URL } from '@/lib/env';
import { openExternal } from '@/lib/open-external';
import { settings, type ClockFormat, type Units } from '@/lib/storage';
import { DATE_FORMATS, formatDate, type DateFormat } from '@/lib/date-format';
import {
  NUMBER_FORMATS,
  numberText,
  resolveNumberStyle,
  type NumberFormat,
} from '@/lib/number-format';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { UNIT_SEGMENTS, useEquipmentUnits, useUnits } from '@/lib/useUnits';
import { useTheme } from '@/theme/theme-context';
import { tokenHex } from '@/theme/tokens';

/** The number every format writes in Settings: a group and a decimal, so the styles differ at a glance. */
const NUMBER_SAMPLE = 1234.5;

const MetricRow = ({ label, value }: { label: string; value: string }) => {
  return (
    <View className="flex-row items-center justify-between py-2">
      <Text className="shrink pr-3 text-sm text-ink-400">{label}</Text>
      <Text className="shrink text-right text-sm font-sans-medium text-ink-100">{value}</Text>
    </View>
  );
};

const ProfileContent = () => {
  const { user, isPremium, isLocalOnly, tier, updateMyProfile, signOut } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const { brand } = useTheme();
  const update = useAppUpdate();
  const [releaseEmails, setReleaseEmails] = useState(() => settings.getReleaseEmails());
  const toast = useToast();
  const dialog = useDialog();
  const router = useRouter();

  const account = useSaveForm<{ name: string }>({
    // Follows the stored name (a revalidation can rename the account), never
    // over what is being typed.
    values: { name: user?.displayName ?? '' },
    resetOptions: { keepDirtyValues: true },
    normalize: ({ name }) => ({ name: name.trim() }),
    onSave: ({ name }) => {
      updateMyProfile({ displayName: name });
      announce(t('profile.accountUpdatedToast'));
    },
  });
  const typedName = useWatch({ control: account.control, name: 'name' });

  const [clock, setClock] = useState<ClockFormat>(settings.getClockFormat());
  const { units, setUnits } = useUnits();
  const equipment = useEquipmentUnits();
  // Set prefill, as the program in progress would open it (automatic: off on
  // Foundations); flipping the switch makes it the lifter's own, everywhere.
  const { data: enrollments } = useLiveQuery(activeEnrollmentQuery(user?.id ?? ''), [user?.id]);
  const setPrefill = useSetPrefill(enrollments[0]?.programId);
  const dateFormat = useDateFormat();
  const numberFormat = useNumberFormat();
  const [sampleDate] = useState(() => new Date());
  if (!user) return null;

  const onSignOut = () => {
    signOut();
    router.replace('/(auth)/sign-in');
  };

  const setPhoto = async (source: 'camera' | 'library') => {
    if (!user) return;
    const outcome = await replaceAvatar(source, user.avatarUri, (avatarUri) =>
      updateMyProfile({ avatarUri }),
    );
    if (outcome === 'saved') announce(t('photos.savedToast'));
    else if (outcome === 'failed') toast.error(t('photos.saveFailed'));
  };

  const onChangePhoto = () => {
    dialog.show({
      title: t('photos.chooseTitle'),
      actions: [
        { label: t('photos.camera'), onPress: () => setPhoto('camera') },
        { label: t('photos.library'), onPress: () => setPhoto('library') },
        { label: t('common.cancel'), style: 'cancel' },
      ],
    });
  };

  const localeSegments: Segment<Locale>[] = LOCALES.map((l) => ({
    value: l.value,
    label: t(l.key),
  }));
  const clockSegments: Segment<ClockFormat>[] = [
    { value: '24', label: t('clock.24') },
    { value: '12', label: t('clock.12') },
  ];
  // A tap on the segment already chosen changes nothing: no write, no profile push.
  const onClockChange = (next: ClockFormat) => {
    if (next === clock) return;
    settings.setClockFormat(next);
    setClock(next);
    if (user) pushProfile(user);
  };
  const onLocaleChange = (next: Locale) => {
    if (next === locale) return;
    setLocale(next);
    if (user) pushProfile(user);
  };
  const onReleaseEmailsChange = (next: boolean) => {
    settings.setReleaseEmails(next);
    setReleaseEmails(next);
    pushProfile(user);
  };
  const onUnitsChange = (next: Units) => {
    if (next === units) return;
    setUnits(next);
    // Units ride the account profile (as the locale does) — no-op for local users.
    pushProfile(user);
  };
  const onEquipmentUnitsChange = (next: Units) => {
    if (next !== equipment.units) equipment.setUnits(next);
  };
  const hasMetrics = typeof user.age === 'number';
  // Every preset shows today's date in that shape, so the choice is concrete;
  // names stay one word so the value fits the trigger on narrow phones.
  const dateFormatItems: SelectItem<DateFormat>[] = DATE_FORMATS.map((f) => {
    const sample = formatDate(sampleDate, f, locale);
    const name =
      f === 'system' ? t('dateFormat.system') : f === 'full' ? t('dateFormat.full') : null;
    return { value: f, label: name ? `${name} · ${sample}` : sample };
  });
  // Shown by example, like the dates: the separators are the whole difference.
  const numberFormatItems: SelectItem<NumberFormat>[] = NUMBER_FORMATS.map((f) => {
    const sample = numberText(NUMBER_SAMPLE, resolveNumberStyle(f, locale));
    return { value: f, label: f === 'system' ? `${t('numberFormat.system')} · ${sample}` : sample };
  });

  return (
    <Screen
      scroll
      edges={['top']}
      contentClassName="px-5 pb-10"
      header={<TopBar showBack title={t('profile.title')} />}
    >
      <Card className="items-center">
        <Pressable
          onPress={onChangePhoto}
          accessibilityRole="button"
          accessibilityLabel={t('profile.changePhoto')}
          className="relative"
        >
          <Avatar uri={user.avatarUri} size={84} />
          <View className="absolute -bottom-0.5 -right-0.5 h-7 w-7 items-center justify-center rounded-full border-2 border-ink-800 bg-brand/10">
            <CameraIcon color={brand} size={13} />
          </View>
        </Pressable>
        <Text className="mt-3 text-xl font-sans-bold text-ink-50">
          {typedName || user.displayName || user.email || t('plan.tier.local')}
        </Text>
        <Text className="mb-3 text-sm text-ink-400">{user.email ?? t('profile.localAccount')}</Text>
        <View className="flex-row items-center gap-2">
          <RoleBadge role={user.role} />
          {isPremium ? (
            <View className="flex-row items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1">
              <StarIcon color={brand} size={11} />
              <Text className="font-mono-medium text-xs uppercase tracking-wider text-brand">
                {t('plan.premium')}
              </Text>
            </View>
          ) : null}
        </View>
      </Card>

      {/* Plan status — always shows the current tier; details live on /plan. */}
      <PressableScale onPress={() => router.push('/plan')} className="mt-7">
        <Card className="flex-row items-center border-brand/30 bg-brand/10">
          <View className="mr-4 h-11 w-11 items-center justify-center rounded-field bg-brand">
            <StarIcon color="#08090d" size={20} />
          </View>
          <View className="flex-1 pr-2">
            <Text className="text-base font-sans-semibold text-ink-50">
              {t('plan.currentTier', { tier: t(`plan.tier.${tier}`) })}
            </Text>
            <Text className="mt-0.5 text-sm text-ink-400">{t('premium.upsellSub')}</Text>
          </View>
          <ChevronRightIcon color={brand} />
        </Card>
      </PressableScale>

      {update ? <UpdateCard update={update} className="mt-4" /> : null}

      {/* Sync is automatic with Premium — no button. The ring around the avatar
          in the top bar is the status surface. While it is paused for maintenance
          (`paused.ts`) the line says so instead. */}
      {isPremium ? (
        <Text className="mt-4 text-center text-xs text-ink-400">
          {t(SYNC_PAUSED ? 'sync.pausedNote' : 'sync.autoHint')}
        </Text>
      ) : null}

      {/* Account */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('profile.account')}
      </Text>
      <Card>
        <View className="gap-4">
          <ControlledInput
            control={account.control}
            name="name"
            rules={{ validate: (v) => v.trim().length > 0 || t('profile.errNameEmpty') }}
            label={t('profile.displayName')}
            autoCapitalize="words"
          />
          {/* Email is the cloud-account identity — managed on metri.info, read-only here. */}
          {user.email ? (
            <Input
              label={t('auth.email')}
              value={user.email}
              disabled
              hint={t('profile.emailLocked')}
            />
          ) : null}
        </View>

        <View className="mt-5">
          <Button
            variant="brand"
            label={t('common.saveChanges')}
            onPress={() => account.submit()}
            disabled={!account.canSave}
          />
        </View>
      </Card>

      {/* Password — managed on the web (single auth surface, like the email).
          Local users have no credentials anywhere, so the section hides. */}
      {isLocalOnly ? null : (
        <>
          <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
            {t('profile.security')}
          </Text>
          <Card>
            <Text className="text-sm leading-6 text-ink-300">{t('profile.passwordWeb')}</Text>
            <TextLink
              label="metri.info"
              size="base"
              className="mt-3"
              onPress={() => openExternal(WEB_URL)}
            />
          </Card>
        </>
      )}

      {/* Which private sections ask for the phone's own unlock. */}
      <PrivacyLockCard />

      {/* Feedback — ideas & bug reports straight to the team (beta lifeline). */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('faq.feedbackTitle')}
      </Text>
      <Card>
        <Text className="text-sm leading-6 text-ink-300">{t('faq.feedbackBody')}</Text>
        <View className="mt-4">
          <Button
            label={t('faq.feedbackCta')}
            variant="secondary"
            onPress={() => openExternal(betaLinks.feedback)}
          />
        </View>
      </Card>

      {/* Updates. The download page is a browser link, so local users get it
          too without touching the network; release emails are account-only. */}
      <SectionLabel label={t('release.sectionTitle')} />
      <Card>
        <MetricRow label={t('release.installed')} value={APP_VERSION} />
        <TextLink
          label={t('release.getLatest')}
          size="base"
          className="mt-2"
          onPress={() => openExternal(downloadPageUrl(locale))}
        />
        {isLocalOnly ? null : (
          <View className="mt-4 flex-row items-center gap-4 border-t border-ink-600 pt-4">
            <View className="flex-1">
              <Text className="text-sm font-sans-medium text-ink-100">{t('release.emails')}</Text>
              <Text className="mt-0.5 text-[11px] leading-4 text-ink-500">
                {t('release.emailsHint')}
              </Text>
            </View>
            <Switch
              value={releaseEmails}
              onValueChange={onReleaseEmailsChange}
              accessibilityLabel={t('release.emails')}
            />
          </View>
        )}
      </Card>

      {/* Language */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('profile.language')}
      </Text>
      <Card>
        <SegmentedControl segments={localeSegments} value={locale} onChange={onLocaleChange} />
      </Card>

      {/* Time format */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('profile.timeFormat')}
      </Text>
      <Card>
        <SegmentedControl segments={clockSegments} value={clock} onChange={onClockChange} />
      </Card>

      {/* Units, two of them: the app-wide one (body weight, goals, calculators)
          rides the account profile; the equipment one (sets, plates, training
          volume) is the gym's, the same key the workout screen's toggle writes. */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('profile.units')}
      </Text>
      <Card>
        <Text className="mb-2 text-sm font-sans-semibold text-ink-100">
          {t('profile.unitsGlobal')}
        </Text>
        <SegmentedControl segments={UNIT_SEGMENTS} value={units} onChange={onUnitsChange} />
        <Text className="mt-2 text-[11px] leading-4 text-ink-500">{t('profile.unitsHint')}</Text>
        <View className="my-4 h-px bg-ink-700" />
        <Text className="mb-2 text-sm font-sans-semibold text-ink-100">
          {t('profile.unitsEquipment')}
        </Text>
        <SegmentedControl
          segments={UNIT_SEGMENTS}
          value={equipment.units}
          onChange={onEquipmentUnitsChange}
        />
        <Text className="mt-2 text-[11px] leading-4 text-ink-500">
          {t('profile.unitsEquipmentHint')}
        </Text>
      </Card>

      {/* Workout: how the session's set rows open. A device setting, like the ± steps. */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('profile.workout')}
      </Text>
      <Card>
        <View className="flex-row items-center gap-4">
          <View className="flex-1">
            <Text className="text-sm font-sans-medium text-ink-100">{t('profile.setPrefill')}</Text>
            <Text className="mt-0.5 text-[11px] leading-4 text-ink-500">
              {t('profile.setPrefillHint')}
            </Text>
          </View>
          <Switch
            value={setPrefill.enabled}
            onValueChange={setPrefill.setEnabled}
            accessibilityLabel={t('profile.setPrefill')}
          />
        </View>
      </Card>

      {/* Date format */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('dateFormat.title')}
      </Text>
      <Card>
        <Select
          items={dateFormatItems}
          value={dateFormat.format}
          onChange={dateFormat.setFormat}
          accessibilityLabel={t('dateFormat.title')}
        />
      </Card>

      {/* Number format: how every number in the app reads ("23,000 lb"), a device setting too. */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('numberFormat.title')}
      </Text>
      <Card>
        <Select
          items={numberFormatItems}
          value={numberFormat.format}
          onChange={numberFormat.setFormat}
          accessibilityLabel={t('numberFormat.title')}
        />
      </Card>

      {/* Body metrics */}
      <Text className="mb-2 mt-7 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {t('profile.bodyMetrics')}
      </Text>
      <Card>
        {hasMetrics ? (
          <>
            <MetricRow
              label={t('profile.sex')}
              value={user.sex === 'female' ? t('bmr.female') : t('bmr.male')}
            />
            <MetricRow
              label={t('profile.age')}
              value={user.age != null ? numberFormat.num(user.age) : '—'}
            />
            <MetricRow
              label={t('profile.height')}
              value={user.heightCm != null ? `${numberFormat.num(user.heightCm)} cm` : '—'}
            />
            <MetricRow
              label={t('profile.weight')}
              value={user.weightKg != null ? `${numberFormat.num(user.weightKg)} kg` : '—'}
            />
            {user.activityLevel ? (
              <MetricRow
                label={t('profile.activity')}
                value={t(`activity.${user.activityLevel}`)}
              />
            ) : null}
          </>
        ) : (
          <Text className="text-sm text-ink-400">{t('profile.noMetricsSaved')}</Text>
        )}
        <View className="mt-4">
          <Button
            label={hasMetrics ? t('profile.updateViaCalc') : t('profile.addMetrics')}
            variant="secondary"
            onPress={() => router.push('/calculators/tdee')}
          />
        </View>
      </Card>

      {/* Sign out — or, for local users, the account upgrade CTA: signing out
          of a device-only profile would just orphan their data. */}
      <View className="mt-8">
        {isLocalOnly ? (
          <Button
            label={t('profile.createAccountCta')}
            variant="secondary"
            onPress={() => router.push('/(auth)/sign-up')}
          />
        ) : (
          <Button
            label={t('profile.signOut')}
            variant="danger"
            onPress={onSignOut}
            leftIcon={<LogOutIcon color={tokenHex('--red-400')} size={18} />}
          />
        )}
      </View>

      <View className="mt-6 flex-row items-center justify-center gap-3">
        <Pressable onPress={() => router.push('/beta')} accessibilityRole="button">
          <Text className="text-xs font-sans-semibold text-ink-400">{t('profile.beta')}</Text>
        </Pressable>
        <Text
          importantForAccessibility="no"
          accessibilityElementsHidden
          className="text-xs text-ink-500"
        >
          ·
        </Text>
        <Pressable onPress={() => router.push('/legal')} accessibilityRole="button">
          <Text className="text-xs font-sans-semibold text-ink-400">{t('legal.title')}</Text>
        </Pressable>
      </View>
    </Screen>
  );
};

/** Behind the private-section lock when the lifter turned it on (`features/app-lock`). */
const Profile = () => (
  <LockGate section="settings">
    <ProfileContent />
  </LockGate>
);

export default Profile;
