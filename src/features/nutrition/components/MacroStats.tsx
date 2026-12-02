import { View } from 'react-native';

import { Stat } from '@/components/ui';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import type { Totals } from '../diary';
import { targetShare } from '../food-log';

type Macros = Pick<Totals, 'kcal' | 'proteinG' | 'carbsG' | 'fatG'>;

type Props = {
  /** Calories and macros; null while there is nothing to count yet (each reads "—"). */
  macros: Macros | null;
  /** Grams rounded to whole ones (a target, a meal's or a day's total); else as given. */
  wholeGrams?: boolean;
  /**
   * The phase's daily targets: each value then says its share of its own ("18% of your target",
   * the food detail). Null or omitted with no phase — no share is ever made up.
   */
  targets?: Macros | null;
  /** Room around the grid (`mt-5`); the rows space themselves. */
  className?: string;
};

/**
 * Calories beside protein, carbs beside fat: the two-by-two of `<Stat>`s every nutrition
 * surface writes energy in (a phase's targets, a food per 100 g and per portion, an amount
 * being logged, a meal, a day plan). Two rows of two, never four across: four columns leave
 * ~67 dp each and the Spanish labels clip (`Stat`'s own note). Calories are always whole.
 */
export const MacroStats = ({ macros, wholeGrams = false, targets, className }: Props) => {
  const t = useT();
  const { num } = useNumberFormat();
  const grams = (g: number) => num(wholeGrams ? Math.round(g) : g);
  const share = (key: keyof Macros): string | undefined => {
    const pct = macros && targets ? targetShare(macros[key], targets[key]) : null;
    return pct == null ? undefined : t('foodLog.ofTarget', { pct });
  };
  return (
    <View className={className}>
      <View className="flex-row">
        <Stat
          label={t('goal.kcal')}
          value={macros ? num(Math.round(macros.kcal)) : '—'}
          note={share('kcal')}
        />
        <Stat
          label={t('goal.protein')}
          value={macros ? grams(macros.proteinG) : '—'}
          unit="g"
          note={share('proteinG')}
        />
      </View>
      <View className="mt-4 flex-row">
        <Stat
          label={t('goal.carbs')}
          value={macros ? grams(macros.carbsG) : '—'}
          unit="g"
          note={share('carbsG')}
        />
        <Stat
          label={t('goal.fat')}
          value={macros ? grams(macros.fatG) : '—'}
          unit="g"
          note={share('fatG')}
        />
      </View>
    </View>
  );
};
