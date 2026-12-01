import { BarChart, type BarGuide } from '@/components/ui';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import type { Targets, WeekReport } from '../reports';
import type { DayLabel } from './report-days';
import { ReportCard } from './ReportCard';

type Props = {
  report: WeekReport;
  targets: Targets | null;
  days: readonly DayLabel[];
  /** The bar read at rest: today in this week, else the last day logged. */
  current: number;
};

/**
 * Each day's calories, with the phase's goal dashed across them and the week's daily average
 * solid — the average is what gets judged, so it is the line to read, not any one bar.
 */
export const WeekCaloriesCard = ({ report, targets, days, current }: Props) => {
  const t = useT();
  const { num } = useNumberFormat();
  const guides: BarGuide[] = [];
  if (targets) {
    guides.push({
      value: targets.kcal,
      label: t('reports.goalLine', { n: Math.round(targets.kcal) }),
      mark: 'dashed',
    });
  }
  if (report.average) {
    guides.push({
      value: report.average.kcal,
      label: t('reports.averageLine', { n: report.average.kcal }),
      mark: 'solid',
    });
  }

  return (
    <ReportCard
      title={t('reports.calories')}
      hint={t('reports.daysLogged', { n: report.daysLogged })}
    >
      <BarChart
        title={t('reports.calories')}
        unit="kcal"
        current={current}
        guides={guides}
        bars={report.days.map((d, i) => ({
          label: days[i].short,
          value: d.logged ? d.totals.kcal : 0,
          display: d.logged ? num(Math.round(d.totals.kcal)) : '—',
          caption: d.logged ? days[i].long : t('reports.notLogged', { day: days[i].long }),
        }))}
      />
    </ReportCard>
  );
};
