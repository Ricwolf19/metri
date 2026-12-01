import * as Clipboard from 'expo-clipboard';
import { Text, View } from 'react-native';

import { Button, Card, ClampedText, useToast } from '@/components/ui';
import { useI18n, useT, type Locale } from '@/i18n';

type Props = {
  /** What to tell the assistant about, in this module's words. */
  body: string;
  /** The prompt, built on the tap in the app's language. */
  prompt: (locale: Locale) => string;
};

/**
 * "Fill it with AI": a ready-made prompt for any assistant, which interviews the
 * lifter and writes the file this module imports. Each module that imports a
 * file carries one beside its data card (the Train tab's JSON, the Nutrition
 * tab's CSV); the prompts live in plain modules, outside the dictionaries.
 */
export const AiPromptCard = ({ body, prompt }: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const toast = useToast();

  const onCopy = async () => {
    await Clipboard.setStringAsync(prompt(locale));
    toast.success(t('plan.aiPromptCopied'));
  };

  return (
    <Card>
      <Text className="text-base font-sans-semibold text-ink-50">{t('plan.aiPromptTitle')}</Text>
      <ClampedText lines={2} className="mt-1 text-sm leading-6 text-ink-400">
        {body}
      </ClampedText>
      <View className="mt-4">
        <Button label={t('plan.aiPromptCopy')} variant="secondary" onPress={() => void onCopy()} />
      </View>
    </Card>
  );
};
