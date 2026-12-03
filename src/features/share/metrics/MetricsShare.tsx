import { Text } from 'react-native';

import { HINT_TEXT } from '@/components/ui/typography';
import type { WeekAverage } from '@/features/body/weekly';
import { dateFromKey, mondayOf } from '@/features/training/dates';
import type { MuscleBalance } from '@/features/training/muscle-load';
import type { BodyPhase } from '@/db/schema';
import { useT } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTodayKey } from '@/lib/useTodayKey';
import { useEquipmentUnits, useUnits } from '@/lib/useUnits';

import { ShareCardButton } from '../ShareCardButton';
import type { SharePage } from '../ShareComposer';
import {
  liftShareable,
  liftShareModel,
  musclesShareable,
  musclesShareModel,
  weightShareable,
  weightShareModel,
  type LiftShareData,
  type WeightShareStyle,
} from './models';

/**
 * The Metrics cards' share buttons, each a ghost glyph for a section heading's
 * `right` that hides while there is nothing to post. They take what the
 * section already read, so a card never reads the database again.
 */

/** The body log's reads (`useBodyLog`) a weight card is made from. */
type WeightLog = {
  weeks: readonly WeekAverage[];
  currentWeek: number;
  weightDeltaKg: number | null;
  goal: { phase: BodyPhase } | null;
};

const WEIGHT_PAGES: WeightShareStyle[] = ['changes', 'full'];

/**
 * The body weight's weekly average as a trend card: CHANGES first (what
 * moved, never the weight, the progress card's rule), FULL beside it.
 */
export const WeightTrendShare = ({ log }: { log: WeightLog }) => {
  const t = useT();
  const { style } = useNumberFormat();
  const { dayMonth } = useDateFormat();
  const { units } = useUnits();
  if (!weightShareable(log)) return null;
  const data = {
    weeks: log.weeks,
    currentWeek: log.currentWeek,
    weightDeltaKg: log.weightDeltaKg,
    phase: log.goal?.phase ?? null,
    units,
    dayMonth,
  };
  const pages = (): SharePage[] =>
    WEIGHT_PAGES.flatMap((show) => {
      // `weightShareable` holds a line in either format; a page is only offered if it draws.
      const probe = weightShareModel({ ...data, show, format: 'square', t, style });
      return probe
        ? [
            {
              key: show,
              label: t(`progressShare.stats.${show}`),
              model: (format) => weightShareModel({ ...data, show, format, t, style }) ?? probe,
            },
          ]
        : [];
    });
  return (
    <ShareCardButton
      label={t('share.weight.action')}
      pages={pages}
      actions={<Text className={HINT_TEXT}>{t('progressShare.statsHint')}</Text>}
    />
  );
};

/** This week's sets per muscle (the rows `WeekSetsCard` draws) as a card. */
export const WeekSetsShare = ({ rows }: { rows: readonly MuscleBalance[] }) => {
  const t = useT();
  const { style } = useNumberFormat();
  const { dayMonth } = useDateFormat();
  const today = useTodayKey();
  if (!musclesShareable(rows)) return null;
  const weekTitle = t('share.weekOf', { date: dayMonth(mondayOf(dateFromKey(today))) });
  const pages = (): SharePage[] => {
    const probe = musclesShareModel({ rows, weekTitle, format: 'square', t, style });
    return probe
      ? [
          {
            key: 'muscles',
            label: t('share.muscles.title'),
            model: (format) => musclesShareModel({ rows, weekTitle, format, t, style }) ?? probe,
          },
        ]
      : [];
  };
  return <ShareCardButton label={t('share.muscles.action')} pages={pages} />;
};

/**
 * A lift's estimated max over its sessions (`buildExerciseSeries`' points) as
 * a trend card, in the gym's unit.
 */
export const LiftTrendShare = ({
  name,
  points,
}: {
  name: string;
  points: LiftShareData['points'];
}) => {
  const t = useT();
  const { style } = useNumberFormat();
  const { dayMonth } = useDateFormat();
  const { units: unit } = useEquipmentUnits();
  if (!liftShareable(points)) return null;
  const pages = (): SharePage[] => {
    const probe = liftShareModel({ name, points, unit, dayMonth, format: 'square', t, style });
    return probe
      ? [
          {
            key: 'lift',
            label: name,
            model: (format) =>
              liftShareModel({ name, points, unit, dayMonth, format, t, style }) ?? probe,
          },
        ]
      : [];
  };
  return <ShareCardButton label={t('share.lift.action')} pages={pages} />;
};
