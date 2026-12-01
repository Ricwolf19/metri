import { Text, View } from 'react-native';

import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT, type TranslationKey } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import {
  FIBER_G_PER_1000_KCAL,
  nutrientRows,
  type NutrientKey,
  type Targets,
  type WeekReport,
} from '../reports';
import { ReportCard } from './ReportCard';

const NAME: Record<NutrientKey, TranslationKey> = {
  kcal: 'goal.kcal',
  proteinG: 'goal.protein',
  carbsG: 'goal.carbs',
  fatG: 'goal.fat',
  fiberG: 'diary.fiber',
};

const Cell = ({ children, strong }: { children: React.ReactNode; strong?: boolean }) => (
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

const Head = ({ children, first }: { children: string; first?: boolean }) => (
  <Text
    numberOfLines={1}
    adjustsFontSizeToFit
    minimumFontScale={0.75}
    maxFontSizeMultiplier={CONTROL_FONT_SCALE}
    className={[
      'font-mono-medium text-[10px] uppercase tracking-wider text-ink-400',
      first ? 'flex-[1.4]' : 'flex-1 text-right',
    ].join(' ')}
  >
    {children}
  </Text>
);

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
        <Text className="text-sm text-ink-400">{t('reports.empty')}</Text>
      ) : (
        <View>
          <View className="flex-row gap-3 pb-2">
            <Head first>{t('reports.nutrient')}</Head>
            <Head>{t('reports.total')}</Head>
            <Head>{t('reports.goal')}</Head>
            <Head>{t('reports.diff')}</Head>
          </View>
          {rows.map((r) => (
            <View
              key={r.key}
              className="min-h-11 flex-row items-center gap-3 border-t border-ink-700 py-2"
            >
              <View className="flex-[1.4] flex-row items-baseline">
                <Text numberOfLines={1} className="shrink text-sm text-ink-100">
                  {t(NAME[r.key])}
                </Text>
                <Text className="ml-1 shrink-0 text-xs text-ink-500">
                  {r.key === 'kcal' ? t('diary.kcal') : 'g'}
                </Text>
              </View>
              <Cell strong>{num(Math.round(r.total))}</Cell>
              <Cell>{r.goal != null ? num(r.goal) : '—'}</Cell>
              <Cell>{r.diff != null ? signed(r.diff) : '—'}</Cell>
            </View>
          ))}
        </View>
      )}
    </ReportCard>
  );
};
