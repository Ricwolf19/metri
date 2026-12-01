import { Pressable, Text, View } from 'react-native';

import { PlusIcon } from '@/components/icons';
import { Card, TextLink } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import type { Meal } from '@/db/schema';
import { MEALS, progress, sumTotals, type Totals } from '@/features/nutrition/diary';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

type Props = {
  /** Today's diary per meal (`useDiary`'s `meals`). */
  meals: Record<Meal, readonly Totals[]>;
  /** The running phase's calories, null with no phase. */
  targetKcal: number | null;
  onAdd: (meal: Meal) => void;
  /** With no phase there is no target: the way to set one. */
  onSetTarget: () => void;
};

/**
 * Today's food as a food diary's home screen puts it: the calories eaten
 * against the phase's target, and one button per meal (`MEALS`, so a meal the
 * diary gains shows here too) straight into the food search for that meal.
 * Deliberately no red, like the diary: one day over is not a failure.
 */
export const FoodTodayCard = ({ meals, targetKcal, onAdd, onSetTarget }: Props) => {
  const t = useT();
  const { num } = useNumberFormat();
  const { brand } = useTheme();
  const eaten = Math.round(sumTotals(MEALS.flatMap((meal) => meals[meal])).kcal);
  const target = targetKcal != null && targetKcal > 0 ? Math.round(targetKcal) : null;
  const left = target != null ? target - eaten : null;
  const kcal = t('diary.kcal');

  return (
    <Card>
      <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
        <View className="flex-row items-baseline">
          <Text className="text-3xl font-sans-bold text-ink-50">{num(eaten)}</Text>
          <Text className="ml-1.5 text-sm text-ink-400">
            {target != null ? `/ ${num(target)} ${kcal}` : kcal}
          </Text>
        </View>
        {left != null ? (
          <Text className="text-xs text-ink-400">
            {left >= 0 ? t('diary.left', { n: left }) : t('diary.over', { n: -left })}
          </Text>
        ) : (
          <TextLink label={t('home.setTarget')} onPress={onSetTarget} />
        )}
      </View>
      {target != null ? (
        <View className="mt-3 h-2 overflow-hidden rounded-full bg-ink-700">
          <View
            className="h-full rounded-full bg-brand"
            style={{ width: `${progress(eaten, target) * 100}%` }}
          />
        </View>
      ) : null}

      <View className="mt-4 flex-row flex-wrap gap-2">
        {MEALS.map((meal) => {
          const name = t(`diary.meal.${meal}`);
          const mealKcal = Math.round(sumTotals(meals[meal]).kcal);
          const logged = meals[meal].length > 0;
          return (
            <Pressable
              key={meal}
              onPress={() => onAdd(meal)}
              accessibilityRole="button"
              accessibilityLabel={[
                t('diary.addTo', { meal: name }),
                logged ? t('home.mealLogged', { n: mealKcal }) : null,
              ]
                .filter(Boolean)
                .join('. ')}
              // Two to a row; an odd last meal takes the row's whole width.
              style={{ flexBasis: '45%', flexGrow: 1 }}
              className="min-h-14 flex-row items-center rounded-field border border-ink-600 bg-ink-850 py-2 pl-3 pr-2 active:bg-ink-700"
            >
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                  className="text-sm font-sans-semibold text-ink-50"
                >
                  {name}
                </Text>
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                  className="text-xs text-ink-400"
                >
                  {logged ? `${num(mealKcal)} ${kcal}` : t('home.mealEmpty')}
                </Text>
              </View>
              <View className="ml-2 h-8 w-8 items-center justify-center rounded-full border border-brand/30 bg-brand/10">
                <PlusIcon color={brand} size={16} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
};
