import { Text, View } from 'react-native';

import { CutleryIcon, DropletIcon } from '@/components/icons';
import { ITEM_TITLE, META_TEXT } from '@/components/ui/typography';
import type { FoodLog, WaterLog } from '@/db/schema';
import { useI18n, useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import { mealColor, waterColor } from '../colors';
import { byMeal, MEALS, sumTotals } from '../diary';
import { useCatalogLookup } from '../catalog';
import { entryLabel } from '../foods';
import { litres, totalMl } from '../water';
import { MacroStats } from './MacroStats';

/** The day's diary as `useDayFood` reads it. */
type Props = { entries: readonly FoodLog[]; drinks: readonly WaterLog[] };

/**
 * A day's food as the day sheet shows it, under the training: the calories and macros, then
 * every meal that holds something — Other included — with what was eaten, and the water
 * drunk. Read-only: the diary itself is where food is changed. Nothing logged, nothing drawn.
 */
export const DayFoodSummary = ({ entries, drinks }: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const lookup = useCatalogLookup();
  const { num } = useNumberFormat();
  const { brand } = useTheme();
  if (!entries.length && !drinks.length) return null;

  const meals = byMeal(entries);
  const totals = sumTotals(entries);
  const water = totalMl(drinks);

  return (
    <View className="mb-3 rounded-card border border-ink-700 bg-ink-850 p-4">
      <View className="flex-row items-center gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-field bg-ink-800">
          <CutleryIcon color={brand} size={18} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className={ITEM_TITLE}>{t('dayDetail.food')}</Text>
          <Text className={`mt-0.5 ${META_TEXT}`}>
            {entries.length === 1
              ? t('dayDetail.foodLineOne', { kcal: Math.round(totals.kcal) })
              : entries.length
                ? t('dayDetail.foodLine', { kcal: Math.round(totals.kcal), n: entries.length })
                : t('dayDetail.noFood')}
          </Text>
        </View>
      </View>

      {entries.length ? <MacroStats className="mt-4" macros={totals} wholeGrams /> : null}

      {MEALS.filter((meal) => meals[meal].length).map((meal) => (
        <View key={meal} className="mt-3 border-t border-ink-700 pt-3">
          <View className="flex-row items-center gap-2.5">
            <View
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: mealColor(meal) }}
            />
            <Text className="min-w-0 flex-1 text-sm font-sans-medium text-ink-50">
              {t(`diary.meal.${meal}`)}
            </Text>
            <Text className="text-xs text-ink-300">
              {num(Math.round(sumTotals(meals[meal]).kcal))} {t('diary.kcal')}
            </Text>
          </View>
          {meals[meal].map((e) => (
            <View key={e.id} className="mt-1 flex-row items-baseline gap-3 pl-5">
              <Text numberOfLines={1} className="min-w-0 flex-1 text-xs text-ink-300">
                {entryLabel(e, lookup, locale)}
                {e.grams != null ? ` · ${num(Math.round(e.grams))} g` : ''}
              </Text>
              <Text className={META_TEXT}>{num(Math.round(e.kcal))}</Text>
            </View>
          ))}
        </View>
      ))}

      {drinks.length ? (
        <View className="mt-3 flex-row items-center gap-2.5 border-t border-ink-700 pt-3">
          <DropletIcon color={waterColor()} size={14} />
          <Text className="min-w-0 flex-1 text-sm font-sans-medium text-ink-50">
            {t('water.title')}
          </Text>
          <Text className="text-xs text-ink-300">{num(litres(water))} L</Text>
        </View>
      ) : null}
    </View>
  );
};
