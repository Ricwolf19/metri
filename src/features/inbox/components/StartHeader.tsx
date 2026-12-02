import { Text, View } from 'react-native';

import { CONTROL_FONT_SCALE, LABEL_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';

/**
 * The first steps' heading: "Getting started · 3 of 7 done" in words, and a
 * bar for the eye under it — hidden from a screen reader, which has the words.
 */
export const StartHeader = ({ done, total }: { done: number; total: number }) => {
  const t = useT();
  const share = total > 0 ? done / total : 0;
  return (
    <View className="pb-1 pt-3">
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className={LABEL_TEXT}
      >
        {`${t('inbox.start.title')} · ${t('inbox.start.progress', { done, total })}`}
      </Text>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-800"
      >
        <View className="h-full rounded-full bg-lime-400" style={{ width: `${share * 100}%` }} />
      </View>
    </View>
  );
};
