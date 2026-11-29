import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, Text, View } from 'react-native';

import { ControlledInput, useSaveForm } from '@/components/form';
import { BrandMark, Button, Screen, useToast } from '@/components/ui';
import { TopBar } from '@/components/TopBar';
import { AuthRejectedError, useAuth } from '@/features/auth/auth-context';
import { useT } from '@/i18n';
import { captureError } from '@/lib/telemetry';
import { LocaleToggle } from '@/i18n/LocaleToggle';

const SignIn = () => {
  const { signInRemote, isLocalOnly } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const t = useT();

  const [error, setError] = useState<string | null>(null);

  // `create`: one request per attempt — the keyboard's "go" and the button used
  // to race each other into two sign-ins. A refusal reopens the form.
  const form = useSaveForm<{ email: string; password: string }>({
    kind: 'create',
    defaultValues: { email: '', password: '' },
    onSave: async ({ email, password }) => {
      if (!email.trim() || !password) {
        setError(t('auth.errEnterCreds'));
        return false;
      }
      setError(null);
      try {
        const { restored } = await signInRemote(email, password);
        // A restored profile brings back settings and language out of sight; a plain
        // sign-in shows for itself.
        if (restored) toast.success(t('auth.profileRestored'));
        else AccessibilityInfo.announceForAccessibility(t('auth.welcomeToast'));
        router.replace('/(tabs)');
        router.push('/beta');
      } catch (e) {
        // A rejected credential is the expected answer, not a defect — only a
        // surprise is worth reporting, and never in the server's own words.
        if (!(e instanceof AuthRejectedError)) captureError(e);
        setError(t('auth.errSignIn'));
        return false;
      }
    },
  });
  const onSubmit = () => form.submit();

  return (
    <Screen
      scroll
      contentClassName="grow justify-center px-6 py-10"
      // Local users come here to link an account and must be able to leave;
      // iOS has no system back, so show the chevron.
      header={
        isLocalOnly ? <TopBar showBack showAvatar={false} right={<LocaleToggle />} /> : undefined
      }
    >
      {isLocalOnly ? null : (
        <View className="absolute right-6 top-3 z-10">
          <LocaleToggle />
        </View>
      )}

      <View className="items-center">
        <BrandMark size={96} />
      </View>

      <Text className="mt-6 text-center text-2xl font-sans-bold text-ink-50">
        {t('auth.welcomeBack')}
      </Text>
      <Text className="mb-6 mt-1 text-center text-sm text-ink-400">{t('auth.signInSubtitle')}</Text>

      <View className="gap-4">
        <ControlledInput
          control={form.control}
          name="email"
          label={t('auth.email')}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          returnKeyType="next"
        />
        <ControlledInput
          control={form.control}
          name="password"
          label={t('auth.password')}
          secureTextEntry
          textContentType="password"
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={onSubmit}
          error={error ?? undefined}
        />

        <Text className="text-xs text-ink-500">{t('auth.cloudNote')}</Text>

        <Button variant="brand" label={t('auth.signIn')} onPress={onSubmit} loading={form.saving} />
      </View>

      <Pressable
        onPress={() => router.push('/(auth)/sign-up')}
        className="mt-8 flex-row items-center justify-center"
        accessibilityRole="button"
      >
        {/* One Text with a nested run, so the pair wraps as a sentence instead of
            two side-by-side boxes running past the edge at a large font scale. */}
        <Text className="shrink text-center text-sm text-ink-300">
          {t('auth.newHere')}{' '}
          <Text className="font-sans-semibold text-brand">{t('auth.createAccount')}</Text>
        </Text>
      </Pressable>

      {/* The open-source promise: the full app works with no account at all. */}
      <Pressable
        onPress={() => router.push('/(auth)/local-setup')}
        className="mt-4 items-center"
        accessibilityRole="button"
      >
        <Text className="text-sm font-sans-semibold text-ink-300">{t('auth.continueWithout')}</Text>
      </Pressable>
    </Screen>
  );
};

export default SignIn;
