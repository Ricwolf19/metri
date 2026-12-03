import * as Clipboard from 'expo-clipboard';
import { Text, View } from 'react-native';

import { Button, Card, useToast } from '@/components/ui';
import { BODY_TEXT, CARD_TITLE } from '@/components/ui/typography';
import { useI18n, useT, type Locale } from '@/i18n';

import { useSheetJob } from './DataEntryRow';

type Props = {
  /** The card's title and lead when a module carries a second prompt (the Nutrition tab's
   * foods and recipes); "Fill it with AI" and its lead otherwise. */
  title?: string;
  lead?: string;
  /** Step two, in this module's words: what to tell the assistant once the prompt is pasted. */
  tell: string;
  /** Step three, in this module's words: what to save its answer as and where to import it. */
  bring: string;
  /** The prompt, built on the tap in the app's language. */
  prompt: (locale: Locale) => string;
};

type StepProps = { n: number; text: string; children?: React.ReactNode };

/**
 * One numbered line of the three: the number in a ring, the step's text wrapping beside it and
 * what the step is done with (the copy button) under the text.
 */
const Step = ({ n, text, children }: StepProps) => {
  const t = useT();
  return (
    <View className="flex-row gap-3">
      {/* The number is read with the text ("Step 2: Paste it…"), never as a bare "2". */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-7 w-7 items-center justify-center rounded-full border border-ink-600 bg-ink-800"
      >
        <Text className="font-mono-medium text-xs text-ink-100">{n}</Text>
      </View>
      <View className="min-w-0 flex-1 gap-3">
        <Text accessibilityLabel={t('plan.aiStep', { n, text })} className={`pt-0.5 ${BODY_TEXT}`}>
          {text}
        </Text>
        {children}
      </View>
    </View>
  );
};

/**
 * "Fill it with AI": a ready-made prompt for any assistant, which interviews the
 * lifter and writes the file this module imports. Each module that imports a
 * file carries one in its data sheet, under the import (`DataEntryRow`: the Train
 * tab's JSON, the Nutrition tab's CSV); the prompts live in plain modules, outside
 * the dictionaries.
 *
 * Laid out as the three things to do, in order (owner's call, 2026-12-02: the
 * paragraph it was read as one more block of text): copy the prompt — the button
 * sits under that step —, paste it into an AI chat and answer it, and import the
 * file it writes with the button above. The copy closes the sheet first
 * (`useSheetJob`), so its toast is seen.
 */
export const AiPromptCard = ({ title, lead, tell, bring, prompt }: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const toast = useToast();
  const run = useSheetJob();

  const onCopy = async () => {
    await Clipboard.setStringAsync(prompt(locale));
    toast.success(t('plan.aiPromptCopied'));
  };

  return (
    <Card>
      <Text className={CARD_TITLE}>{title ?? t('plan.aiPromptTitle')}</Text>
      <Text className={`mt-1 ${BODY_TEXT}`}>{lead ?? t('plan.aiPromptLead')}</Text>
      <View className="mt-4 gap-4">
        <Step n={1} text={t('plan.aiStepCopy')}>
          <Button
            label={t('plan.aiPromptCopy')}
            variant="secondary"
            onPress={() => run(() => void onCopy())}
          />
        </Step>
        <Step n={2} text={tell} />
        <Step n={3} text={bring} />
      </View>
    </Card>
  );
};
