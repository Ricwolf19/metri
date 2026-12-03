import { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  ZoomIn,
} from 'react-native-reanimated';

import { CheckIcon, ChevronRightIcon, PlusIcon, StarIcon } from '@/components/icons';
import { Button, Card, StatRow } from '@/components/ui';
import {
  CARD_TITLE,
  CONTROL_FONT_SCALE,
  ITEM_TITLE,
  LABEL_TEXT,
  LEAD_TEXT,
  META_TEXT,
  VALUE_TEXT,
} from '@/components/ui/typography';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import type { DoneMark, ExerciseDone } from '../exercise-done';
import { isPair } from '../load';
import { fromKgHalf } from '../progression';
import { recordReason, setText, signedNumber, signedPercent } from '../summary-copy';

/** The card rising into place, the check, then the meter filling set by set: under a second. */
const ENTER_MS = 280;
const CHECK_DELAY_MS = 120;
const CHECK_MS = 240;
const MARK_DELAY_MS = 200;
const MARK_STEP_MS = 70;
const MARK_MS = 180;

// Decoration only: with reduce motion on, each lands at once (`ReduceMotion.System`).
// Timing all the way, never a spring.
const EASE_OUT = Easing.out(Easing.cubic);
const enterCard = FadeInDown.duration(ENTER_MS).easing(EASE_OUT).reduceMotion(ReduceMotion.System);
const enterCheck = ZoomIn.delay(CHECK_DELAY_MS)
  .duration(CHECK_MS)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);
const enterMark = (i: number) =>
  FadeIn.delay(MARK_DELAY_MS + i * MARK_STEP_MS)
    .duration(MARK_MS)
    .reduceMotion(ReduceMotion.System);

/** A filled bar for a set done (extra ones too), a hollow red one for a skipped set. */
const MARK_CLASS: Record<DoneMark, string> = {
  logged: 'bg-brand',
  extra: 'bg-brand',
  skipped: 'border border-red-400',
  open: 'bg-ink-700',
};

/** One number of the card: its name over it, the value shrinking to its third rather than clipping. */
const Cell = ({ label, value }: { label: string; value: string }) => (
  <View accessible accessibilityLabel={`${label}: ${value}`} className="min-w-0 flex-1">
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.75}
      maxFontSizeMultiplier={CONTROL_FONT_SCALE}
      className={LABEL_TEXT}
    >
      {label}
    </Text>
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      maxFontSizeMultiplier={CONTROL_FONT_SCALE}
      className={`mt-1 text-lg tabular-nums ${VALUE_TEXT}`}
    >
      {value}
    </Text>
  </View>
);

type Props = {
  stats: ExerciseDone;
  unit: Units;
  /** The exercise the session heads for next (`sessionNext`), or null when nothing is open. */
  next: { name: string } | null;
  onNext: () => void;
  /** One more set on this exercise: an extra row opens under the plan. */
  onAddSet: () => void;
  /**
   * The plan was settled while the lifter watched (not a page opened on an
   * exercise already done): the card plays its entrance. At rest it is drawn
   * whole either way — every motion is an `entering` animation, which leaves
   * the view in place if it never runs.
   */
  celebrate: boolean;
  /** Called once, on its first layout, when it celebrates: the screen scrolls it into view. */
  onShown?: () => void;
  /** A set of the exercise is open for a correction: the card waits, its actions disabled. */
  locked?: boolean;
};

/**
 * The finish of an exercise (owner's call, 2026-12-03: "a bit like a game, and
 * useful"): once its plan is settled the session stays on the exercise and
 * this card closes its page — a check, the sets as a meter (done, skipped,
 * extra), the sets against the plan, the top set and the volume (reps on body
 * weight), what changed against "Last training" in neutral numbers, and the
 * record the summary will name. Then the two ways on, side by side: "Add a
 * set" opens an extra row here, and "Next exercise", the screen's one lime
 * action, pages to where the session heads (`sessionNext`). The rest timer
 * keeps running in the dock meanwhile.
 */
export const ExerciseDoneCard = ({
  stats,
  unit,
  next,
  onNext,
  onAddSet,
  celebrate,
  onShown,
  locked = false,
}: Props) => {
  const t = useT();
  const { num, style } = useNumberFormat();
  const { brand, brandContrast } = useTheme();
  const shown = useRef(false);
  const { best, vsLast, record } = stats;
  // Body weight with nothing added moves no volume: the card counts reps instead.
  const byReps = stats.volumeKg <= 0;

  const bestText = !best
    ? '—'
    : best.weightKg > 0
      ? `${isPair(best.load) ? '2 × ' : ''}${setText(best, unit, style)}`
      : t('exerciseDone.reps', { n: best.reps });
  const change = vsLast
    ? [
        byReps && vsLast.volumeDeltaKg === 0
          ? t('exerciseDone.reps', { n: signedNumber(vsLast.repsDelta, style) })
          : `${signedNumber(fromKgHalf(vsLast.volumeDeltaKg, unit), style)} ${unit}`,
        vsLast.e1rmGain != null
          ? t('training.summaryE1rm', { pct: signedPercent(vsLast.e1rmGain, style) })
          : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : null;

  return (
    <Animated.View
      testID="exercise-done"
      entering={celebrate ? enterCard : undefined}
      onLayout={() => {
        if (!celebrate || shown.current) return;
        shown.current = true;
        onShown?.();
      }}
      className="mt-3"
    >
      <Card>
        <View className="flex-row items-center gap-3">
          <Animated.View
            entering={celebrate ? enterCheck : undefined}
            className="h-9 w-9 items-center justify-center rounded-full bg-brand"
          >
            <CheckIcon color={brandContrast} size={20} strokeWidth={2.5} />
          </Animated.View>
          <Text accessibilityRole="header" className={`min-w-0 flex-1 ${CARD_TITLE}`}>
            {t('exerciseDone.title')}
          </Text>
        </View>

        {/* The sets as a meter, filling one by one as the card lands: decoration,
         * since the Sets number says the same in words. */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="mt-4 flex-row gap-1"
        >
          {stats.marks.map((mark, i) => (
            <View key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
              <Animated.View
                entering={celebrate && mark !== 'open' ? enterMark(i) : undefined}
                testID={`done-mark-${mark}`}
                className={`h-full rounded-full ${MARK_CLASS[mark]}`}
              />
            </View>
          ))}
        </View>

        <StatRow className="mt-4">
          <Cell
            label={t('exerciseDone.sets')}
            value={`${num(stats.logged)}/${num(stats.planned)}`}
          />
          <Cell label={t('exerciseDone.best')} value={bestText} />
          <Cell
            label={t(byReps ? 'training.reps' : 'training.summaryVolume')}
            value={byReps ? num(stats.reps) : `${num(fromKgHalf(stats.volumeKg, unit))} ${unit}`}
          />
        </StatRow>

        {record ? (
          <View className="mt-4 flex-row items-center gap-2">
            <StarIcon color={brand} size={14} />
            <Text className={`min-w-0 flex-1 ${LEAD_TEXT}`}>
              <Text className={ITEM_TITLE}>{t('exerciseDone.record')}</Text>
              {` · ${recordReason(record, unit, t, style)}`}
            </Text>
          </View>
        ) : null}
        {change ? (
          <Text className={`mt-3 ${LEAD_TEXT}`}>{t('exerciseDone.vsLast', { change })}</Text>
        ) : null}

        {next ? (
          <Text numberOfLines={1} className={`mt-4 ${META_TEXT}`}>
            {t('exerciseDone.upNext', { name: next.name })}
          </Text>
        ) : null}
        <View className={`${next ? 'mt-2' : 'mt-4'} flex-row gap-2`}>
          <View className="flex-1">
            <Button
              variant="brandSoft"
              label={t('exerciseDone.addSet')}
              leftIcon={<PlusIcon color={brand} size={16} />}
              onPress={onAddSet}
              disabled={locked}
            />
          </View>
          {next ? (
            <Pressable
              onPress={onNext}
              disabled={locked}
              accessibilityRole="button"
              accessibilityLabel={t('exerciseDone.nextLabel', { name: next.name })}
              accessibilityState={{ disabled: locked }}
              className={[
                'min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-field bg-brand px-4 py-2.5 active:opacity-90',
                locked ? 'opacity-50' : '',
              ].join(' ')}
            >
              <Text
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className="shrink text-center text-sm font-sans-semibold text-brandContrast"
              >
                {t('exerciseDone.next')}
              </Text>
              <ChevronRightIcon color={brandContrast} size={18} />
            </Pressable>
          ) : null}
        </View>
      </Card>
    </Animated.View>
  );
};
