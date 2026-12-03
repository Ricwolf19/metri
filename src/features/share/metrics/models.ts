import type { BodyPhase } from '@/db/schema';
import type {
  MusclesCardModel,
  SessionFormat,
  ShareMetric,
  TrendCardModel,
} from '@/components/ui/share/card-model';
import { PANEL_FIT } from '@/components/ui/share/card-sizes';
import { SHARE } from '@/components/ui/share/palette';
import { normalizeSeries } from '@/components/ui/share/trend-geometry';
import type { WeekAverage } from '@/features/body/weekly';
import { barShare, TARGET_BAND } from '@/features/metrics/muscle-week';
import { dateFromKey } from '@/features/training/dates';
import { balanceFill } from '@/features/training/muscle-colors';
import { WEEKLY_SET_TARGET, type MuscleBalance } from '@/features/training/muscle-load';
import { muscleHeadKey } from '@/features/training/muscles';
import { fromKg, fromKgHalf } from '@/features/training/progression';
import type { TFunction } from '@/i18n';
import { numberText, type NumberStyle } from '@/lib/number-format';
import type { Units } from '@/lib/storage';

/**
 * What the Metrics cards say (owner's call, 2026-12-03: "useful components to
 * share metrics as an image"): the body weight's weekly average, the week's
 * sets per muscle and a lift's estimated max over time. Plain data built from
 * what the sections already read, so each card is tested without a view and
 * reads as its section does. Dates come in written by the lifter's preset
 * (`dayMonth`), numbers in their style.
 */

type Common = { format: SessionFormat; t: TFunction; style: NumberStyle };

/** A day as the lifter's preset writes it short ("3 Dec", "12/03"). */
type DayMonth = (d: Date) => string;

const signedText = (n: number, style: NumberStyle, maxDecimals = 1) =>
  numberText(n, style, { sign: true, maxDecimals });

// -- Body weight --------------------------------------------------------------

/**
 * How the body weight is shown. CHANGES by default, as the progress card
 * (2026-11-17): what moved, never the weight itself; FULL prints it.
 */
export type WeightShareStyle = 'changes' | 'full';

export type WeightShareData = {
  /** The body log's weekly averages (`weeklyAverages`), oldest first. */
  weeks: readonly WeekAverage[];
  currentWeek: number;
  /** This week's average against last week's, kg; null without both. */
  weightDeltaKg: number | null;
  phase: BodyPhase | null;
  units: Units;
  dayMonth: DayMonth;
};

/** The weeks a card draws: up to this week, as many as the format holds. */
const shownWeeks = (
  data: Pick<WeightShareData, 'weeks' | 'currentWeek'>,
  format: SessionFormat,
): readonly WeekAverage[] =>
  data.weeks.filter((w) => w.index <= data.currentWeek).slice(-PANEL_FIT[format].points);

/**
 * Whether there is a trend to post: two weeks with an average inside the
 * shorter window (the square's), so either format draws a line.
 */
export const weightShareable = (data: Pick<WeightShareData, 'weeks' | 'currentWeek'>): boolean =>
  shownWeeks(data, 'square').filter((w) => w.avgKg != null).length >= 2;

export const weightShareModel = (
  data: WeightShareData & Common & { show: WeightShareStyle },
): TrendCardModel | null => {
  const { units, t, style, dayMonth } = data;
  const shown = shownWeeks(data, data.format);
  const known = shown.filter((w): w is WeekAverage & { avgKg: number } => w.avgKg != null);
  if (known.length < 2) return null;
  const first = known[0];
  const last = known[known.length - 1];
  const inUnit = (kg: number) => fromKg(kg, units);
  const since = t('share.weight.since', { date: dayMonth(dateFromKey(first.weekStart)) });
  const change = `${signedText(inUnit(last.avgKg) - inUnit(first.avgKg), style)} ${units}`;
  const weekly =
    data.weightDeltaKg != null
      ? t('share.weight.vsLastWeek', {
          change: `${signedText(inUnit(data.weightDeltaKg), style)} ${units}`,
        })
      : undefined;
  const counts: ShareMetric[] = [
    { label: t('share.weight.weeks'), value: numberText(known.length, style) },
    {
      label: t('share.weight.weighIns'),
      value: numberText(
        known.reduce((n, w) => n + w.n, 0),
        style,
      ),
    },
  ];
  const latestLabel =
    last.index === data.currentWeek
      ? t('share.weight.thisWeek')
      : t('share.weekOf', { date: dayMonth(dateFromKey(last.weekStart)) });
  return {
    look: 'trend',
    eyebrow: t('share.weight.eyebrow'),
    title: t('share.weight.title'),
    subtitle: data.phase ? t(`goal.phase.${data.phase}`) : undefined,
    footer: t('share.footer'),
    hero:
      data.show === 'full'
        ? {
            label: latestLabel,
            value: numberText(inUnit(last.avgKg), style, { maxDecimals: 1 }),
            unit: units,
            note: weekly,
          }
        : {
            label: since,
            value: signedText(inUnit(last.avgKg) - inUnit(first.avgKg), style),
            unit: units,
            note: weekly,
          },
    // The line has no scale printed on it: its shape is the change, never the weight.
    points: normalizeSeries(shown.map((w) => w.avgKg)),
    axis: {
      from: dayMonth(dateFromKey(shown[0].weekStart)),
      to: dayMonth(dateFromKey(shown[shown.length - 1].weekStart)),
    },
    metrics: data.show === 'full' ? [{ label: since, value: change }, ...counts] : counts,
  };
};

// -- Sets per muscle ----------------------------------------------------------

export type MusclesShareData = {
  /** This week's sets per head (`muscleBalance` over `setsThisWeek`). */
  rows: readonly MuscleBalance[];
  /** "Week of 30 Nov". */
  weekTitle: string;
};

/** Whether anything was trained this week. */
export const musclesShareable = (rows: readonly MuscleBalance[]): boolean =>
  rows.some((r) => r.sets > 0);

export const musclesShareModel = (data: MusclesShareData & Common): MusclesCardModel | null => {
  const { t, style, format } = data;
  const trained = data.rows.filter((r) => r.sets > 0).sort((a, b) => b.sets - a.sets);
  if (!trained.length) return null;
  const fit = PANEL_FIT[format].muscles;
  const shown = trained.slice(0, fit);
  const onTarget = trained.filter((r) => r.status === 'optimal').length;
  return {
    look: 'muscles',
    eyebrow: t('share.muscles.eyebrow'),
    title: t('share.muscles.title'),
    subtitle: data.weekTitle,
    footer: t('share.footer'),
    hero: {
      label: t('share.muscles.onTarget'),
      value: numberText(onTarget, style),
      unit: t('share.muscles.ofTrained', { n: trained.length }),
      note: t('share.muscles.range', { min: WEEKLY_SET_TARGET.min, max: WEEKLY_SET_TARGET.max }),
    },
    rows: shown.map((r) => ({
      label: t(muscleHeadKey(r.head)),
      value: numberText(r.sets, style, { maxDecimals: 1 }),
      share: barShare(r.sets),
      color: balanceFill({ brand: SHARE.brand }, r.status),
    })),
    band: { start: TARGET_BAND.start, end: TARGET_BAND.end },
    more:
      trained.length > shown.length
        ? t('share.more', { n: trained.length - shown.length })
        : undefined,
  };
};

// -- A lift's estimated max ---------------------------------------------------

export type LiftShareData = {
  /** The exercise's name as the app writes it (`exerciseDisplayName`). */
  name: string;
  /** Its sessions, oldest first (`buildExerciseSeries`): when, and the e1RM, kg. */
  points: readonly { at: number; e1rmKg: number | null }[];
  /** The gym's unit (`useEquipmentUnits`). */
  unit: Units;
  dayMonth: DayMonth;
};

/** Whether there is a line to post: two sessions with an estimate. */
export const liftShareable = (points: LiftShareData['points']): boolean =>
  points.filter((p) => p.e1rmKg != null).length >= 2;

export const liftShareModel = (data: LiftShareData & Common): TrendCardModel | null => {
  const { unit, t, style, dayMonth } = data;
  // A session with no estimate (a high-rep day, a set far from failure) is left out, not a gap.
  const known = data.points
    .filter((p): p is { at: number; e1rmKg: number } => p.e1rmKg != null)
    .slice(-PANEL_FIT[data.format].points);
  if (known.length < 2) return null;
  const values = known.map((p) => fromKgHalf(p.e1rmKg, unit));
  const first = values[0];
  const last = values[values.length - 1];
  const delta = last - first;
  const pct = first > 0 ? (delta / first) * 100 : 0;
  const from = dayMonth(new Date(known[0].at));
  return {
    look: 'trend',
    eyebrow: t('share.lift.eyebrow'),
    title: data.name,
    footer: t('share.footer'),
    hero: {
      label: t('share.lift.latest'),
      value: numberText(last, style),
      unit,
      note: t('share.lift.since', { change: `${signedText(delta, style)} ${unit}`, date: from }),
    },
    points: normalizeSeries(values),
    axis: { from, to: dayMonth(new Date(known[known.length - 1].at)) },
    metrics: [
      { label: t('share.lift.best'), value: `${numberText(Math.max(...values), style)} ${unit}` },
      { label: t('share.lift.change'), value: `${signedText(pct, style, 0)}%` },
      { label: t('share.lift.sessions'), value: numberText(known.length, style) },
    ],
  };
};
