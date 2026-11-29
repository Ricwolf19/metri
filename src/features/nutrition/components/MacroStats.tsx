import { View } from 'react-native';

import { Stat } from '@/components/ui';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import type { Totals } from '../diary';

type Props = {
  /** Calories and macros; null while there is nothing to count yet (each reads "—"). */
  macros: Pick<Totals, 'kcal' | 'proteinG' | 'carbsG' | 'fatG'> | null;
  /** Grams rounded to whole ones (a target, a meal's or a day's total); else as given. */
  wholeGrams?: boolean;
  /** Room around the grid (`mt-5`); the rows space themselves. */
  className?: string;
};

/**
 * Calories beside protein, carbs beside fat: the two-by-two of `<Stat>`s every nutrition
 * surface writes energy in (a phase's targets, a food per 100 g and per portion, an amount
 * being logged, a meal, a day plan). Two rows of two, never four across: four columns leave
 * ~67 dp each and the Spanish labels clip (`Stat`'s own note). Calories are always whole.
 */
export const MacroStats = ({ macros, wholeGrams = false, className }: Props) => {
  const t = useT();
  const { num } = useNumberFormat();
  const grams = (g: number) => num(wholeGrams ? Math.round(g) : g);
  return (
    <View className={className}>
      <View className="flex-row">
        <Stat label={t('goal.kcal')} value={macros ? num(Math.round(macros.kcal)) : '—'} />
        <Stat label={t('goal.protein')} value={macros ? grams(macros.proteinG) : '—'} unit="g" />
      </View>
      <View className="mt-4 flex-row">
        <Stat label={t('goal.carbs')} value={macros ? grams(macros.carbsG) : '—'} unit="g" />
        <Stat label={t('goal.fat')} value={macros ? grams(macros.fatG) : '—'} unit="g" />
      </View>
    </View>
  );
};
