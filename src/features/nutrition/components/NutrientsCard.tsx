import { Text, View } from 'react-native';

import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { FIBER_G_PER_1000_KCAL, nutrientRows, type Targets, type WeekReport } from '../reports';
import { NutrientCell, NutrientHead, NutrientName } from './NutrientTable';
import { ReportCard } from './ReportCard';

/**
 * Every nutrient metri stores — calories, protein, carbs, fat, fiber — as the logged days'
 * total against the goal for those same days, and the difference. The difference is signed,
 * never coloured: over or under on food is information, not a failure.
 */
export const NutrientsCard = ({
  report,
  targets,
}: {
  report: WeekReport;
  targets: Targets | null;
}) => {
  const t = useT();
  const { num, signed } = useNumberFormat();
  const rows = nutrientRows(report, targets);

  return (
    <ReportCard
      title={t('reports.nutrients')}
      hint={
        targets
          ? t('reports.nutrientsHint', {
              n: report.daysLogged,
              fiber: FIBER_G_PER_1000_KCAL,
              per: 1000,
            })
          : t('reports.noGoals')
      }
    >
      {report.daysLogged === 0 ? (
        <Text className="text-sm text-ink-300">{t('reports.empty')}</Text>
      ) : (
        <View>
          <View className="flex-row gap-3 pb-2">
            <NutrientHead first>{t('reports.nutrient')}</NutrientHead>
            <NutrientHead>{t('reports.total')}</NutrientHead>
            <NutrientHead>{t('reports.goal')}</NutrientHead>
            <NutrientHead>{t('reports.diff')}</NutrientHead>
          </View>
          {rows.map((r) => (
            <View
              key={r.key}
              className="min-h-11 flex-row items-center gap-3 border-t border-ink-700 py-2"
            >
              <NutrientName nutrient={r.key} />
              <NutrientCell strong>{num(Math.round(r.total))}</NutrientCell>
              <NutrientCell>{r.goal != null ? num(r.goal) : '—'}</NutrientCell>
              <NutrientCell>{r.diff != null ? signed(r.diff) : '—'}</NutrientCell>
            </View>
          ))}
        </View>
      )}
    </ReportCard>
  );
};
