import { Text, View } from 'react-native';

import { XIcon } from '@/components/icons';
import { Button, IconButton } from '@/components/ui';
import { HINT_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/**
 * metrifitness.com's prefill notice: a dot and "Filled in from your profile and latest
 * logs. Edit anything below.", with its dismiss — plus the app's "Use defaults",
 * which puts the fields the facts filled back on the calculator's defaults. Sky
 * (`info`), the app's informational tone, where the web draws its brand dot: lime
 * here is a selection or an active state, and the slider's fill right under it.
 * The dot is the legend of the tag each filled field carries (`SourceTag`).
 * Neither action is destructive (nothing stored changes), so both are a tap.
 */
export const PrefillNotice = ({
  onDismiss,
  onUseDefaults,
}: {
  /** Hides the notice; every value stays. */
  onDismiss: () => void;
  onUseDefaults: () => void;
}) => {
  const t = useT();
  const { muted } = useTheme();
  return (
    <View className="rounded-field border border-info/25 bg-info/5 px-3 pb-3 pt-3.5">
      {/* Clear of the close button, which sits in the corner at its full 44 dp. */}
      <View className="flex-row items-start gap-2 pr-8">
        <View className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-info" />
        <Text className={`flex-1 ${HINT_TEXT}`}>{t('calc.profilePrefilled')}</Text>
      </View>
      {/* Under the sentence, past the dot. */}
      <View className="mt-3 pl-3.5">
        <Button
          label={t('calc.prefillUseDefaults')}
          variant="outline"
          size="sm"
          fullWidth={false}
          // 31.5 dp tall + 7 each side: past the 44 dp floor without a heavier button.
          hitSlop={7}
          onPress={onUseDefaults}
        />
      </View>
      {/* The corner's full 44 dp: the button's slop reaches past it, never short of it. */}
      <View className="absolute right-0 top-0 min-h-11 min-w-11 items-center justify-center">
        <IconButton
          tone="ghost"
          icon={<XIcon color={muted} size={14} />}
          accessibilityLabel={t('calc.prefillHide')}
          onPress={onDismiss}
        />
      </View>
    </View>
  );
};
