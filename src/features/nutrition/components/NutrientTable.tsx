import { Text, View } from 'react-native';

import { CONTROL_FONT_SCALE, META_TEXT } from '@/components/ui/typography';
import { useT, type TranslationKey } from '@/i18n';

import type { NutrientKey } from '../reports';

const NAME: Record<NutrientKey, TranslationKey> = {
  kcal: 'goal.kcal',
  proteinG: 'goal.protein',
  carbsG: 'goal.carbs',
  fatG: 'goal.fat',
  fiberG: 'diary.fiber',
};

/**
 * The pieces of a nutrients table — a name column, then numbers right-aligned in equal columns
 * (the week's total against its goal, a day plan against the phase): headers, the nutrient's
 * name with its unit, a number cell. Each shrinks to fit rather than wraps, so Spanish never
 * knocks a row off its baseline.
 */
export const NutrientHead = ({ children, first }: { children: string; first?: boolean }) => (
  <Text
    numberOfLines={1}
    adjustsFontSizeToFit
    minimumFontScale={0.75}
    maxFontSizeMultiplier={CONTROL_FONT_SCALE}
    className={[
      'font-mono-medium text-[10px] uppercase tracking-wider text-ink-300',
      first ? 'flex-[1.4]' : 'flex-1 text-right',
    ].join(' ')}
  >
    {children}
  </Text>
);

export const NutrientName = ({ nutrient }: { nutrient: NutrientKey }) => {
  const t = useT();
  return (
    <View className="flex-[1.4] flex-row items-baseline">
      <Text numberOfLines={1} className="shrink text-sm text-ink-100">
        {t(NAME[nutrient])}
      </Text>
      <Text className={`ml-1 shrink-0 ${META_TEXT}`}>
        {nutrient === 'kcal' ? t('diary.kcal') : 'g'}
      </Text>
    </View>
  );
};

export const NutrientCell = ({ children, strong }: { children: string; strong?: boolean }) => (
  <Text
    numberOfLines={1}
    adjustsFontSizeToFit
    minimumFontScale={0.75}
    maxFontSizeMultiplier={CONTROL_FONT_SCALE}
    className={[
      'flex-1 text-right text-sm',
      strong ? 'font-sans-semibold text-ink-50' : 'text-ink-300',
    ].join(' ')}
  >
    {children}
  </Text>
);
