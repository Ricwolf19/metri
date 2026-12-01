import { Text, View } from 'react-native';

import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { mealColor } from '../colors';
import type { WeekReport } from '../reports';
import { ReportCard } from './ReportCard';

/**
 * Where the week's calories came from, meal by meal: one bar split in the meals' colours, then
 * every meal with its calories a logged day and its share. A row per meal rather than a pie:
 * the numbers are read, not guessed from angles, and the colours match the meals on Today.
 */
export const MealSplitCard = ({ report }: { report: WeekReport }) => {
  const t = useT();
  const { num } = useNumberFormat();
  const shares = report.meals.filter((m) => m.percent > 0);

  return (
    <ReportCard title={t('reports.byMeal')} hint={t('reports.byMealHint')}>
      {report.daysLogged ? (
        <>
          <View className="h-3 flex-row overflow-hidden rounded-full bg-ink-700">
            {shares.map((m) => (
              <View
                key={m.meal}
                style={{ width: `${m.percent}%`, backgroundColor: mealColor(m.meal) }}
              />
            ))}
          </View>
          <View className="mt-3">
            {report.meals.map((m, i) => (
              <View
                key={m.meal}
                className={[
                  'min-h-11 flex-row items-center gap-3 py-2',
                  i > 0 ? 'border-t border-ink-700' : '',
                ].join(' ')}
              >
                <View
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: mealColor(m.meal) }}
                />
                <Text numberOfLines={1} className="min-w-0 flex-1 text-sm text-ink-100">
                  {t(`diary.meal.${m.meal}`)}
                </Text>
                <Text className="text-sm text-ink-300">
                  {num(m.avgKcal)} {t('diary.kcal')}
                </Text>
                <Text className="min-w-12 text-right text-sm font-sans-semibold text-ink-50">
                  {num(m.percent)}%
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : (
        <Text className="text-sm text-ink-400">{t('reports.empty')}</Text>
      )}
    </ReportCard>
  );
};
