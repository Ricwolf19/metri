import { Pressable, Text } from 'react-native';

import { UndoIcon } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/**
 * "Back to session" in the summary's top bar: a glyph and a short verb, a
 * 44 dp pill at the bar's end. It reopens the session just finished, to add
 * or fix sets (`reopenWorkout`); the summary offers it only right after the
 * finish (`canReopenFromSummary`).
 */
export const ReopenSessionButton = ({ onPress }: { onPress: () => void }) => {
  const t = useT();
  const { muted } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      // The pill says only the verb; the name says what reopens (it keeps the word shown).
      accessibilityLabel={t('training.summaryReopenLabel')}
      accessibilityHint={t('training.summaryReopenHint')}
      className="min-h-11 flex-row items-center gap-1.5 rounded-full border border-ink-700 bg-ink-800 px-3.5 active:bg-ink-700"
    >
      <UndoIcon color={muted} size={16} />
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="text-sm font-sans-semibold text-ink-100"
      >
        {t('training.summaryReopen')}
      </Text>
    </Pressable>
  );
};
