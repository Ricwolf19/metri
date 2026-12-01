import { Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { macroColor, type Macro } from '../colors';
import { progress, type Totals } from '../diary';
import { FIBER_G_PER_1000_KCAL, type Targets } from '../reports';
import { KcalRing } from './KcalRing';

type BarProps = { label: string; value: number; target: number | null; color: string | null };

const Bar = ({ label, value, target, color }: BarProps) => {
  const { num } = useNumberFormat();
  return (
    <View>
      {/* The label and the amount share a line while they fit and wrap rather than clip
          (Spanish at a large font). */}
      <View className="flex-row flex-wrap items-baseline justify-between gap-x-2">
        <Text
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="font-mono-medium text-[10px] uppercase tracking-wider text-ink-400"
        >
          {label}
        </Text>
        <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} className="text-[11px] text-ink-300">
          {num(Math.round(value))}
          {target ? ` / ${num(Math.round(target))}` : ''} g
        </Text>
      </View>
      <View className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-700">
        <View
          className={['h-full rounded-full', color ? '' : 'bg-ink-300'].join(' ')}
          style={{
            width: `${progress(value, target) * 100}%`,
            ...(color ? { backgroundColor: color } : null),
          }}
        />
      </View>
    </View>
  );
};

const MACROS: {
  macro: Macro;
  key: 'proteinG' | 'carbsG' | 'fatG';
  label: 'goal.protein' | 'goal.carbs' | 'goal.fat';
}[] = [
  { macro: 'protein', key: 'proteinG', label: 'goal.protein' },
  { macro: 'carbs', key: 'carbsG', label: 'goal.carbs' },
  { macro: 'fat', key: 'fatG', label: 'goal.fat' },
];

/**
 * The day so far against the phase's targets: the calories as a ring, the macros and fiber
 * as bars in their own colours (the ones the week's macro chart uses). Deliberately no red:
 * going over on one day is not a failure, and what gets judged is the week. With no phase set
 * the totals still show, just without targets.
 */
export const DayTotalsCard = ({ totals, targets }: { totals: Totals; targets: Targets | null }) => {
  const t = useT();
  const { num } = useNumberFormat();
  const eaten = num(Math.round(totals.kcal));
  const left = targets ? Math.round(targets.kcal - totals.kcal) : null;
  const fiberTarget = targets ? (targets.kcal / 1000) * FIBER_G_PER_1000_KCAL : null;

  return (
    <Card>
      <View className="flex-row items-center gap-5">
        <KcalRing
          fraction={progress(totals.kcal, targets?.kcal)}
          value={eaten}
          caption={targets ? t('diary.ofKcal', { n: Math.round(targets.kcal) }) : t('diary.kcal')}
          accessibilityLabel={
            targets
              ? t('diary.ringLabel', {
                  eaten: Math.round(totals.kcal),
                  target: Math.round(targets.kcal),
                })
              : t('diary.ringLabelBare', { eaten: Math.round(totals.kcal) })
          }
        />
        <View className="min-w-0 flex-1 gap-2.5">
          {left != null ? (
            <Text className="text-sm font-sans-semibold text-ink-100">
              {left >= 0 ? t('diary.left', { n: left }) : t('diary.over', { n: -left })}
            </Text>
          ) : null}
          {MACROS.map((m) => (
            <Bar
              key={m.macro}
              label={t(m.label)}
              value={totals[m.key]}
              target={targets?.[m.key] ?? null}
              color={macroColor(m.macro)}
            />
          ))}
          <Bar label={t('diary.fiber')} value={totals.fiberG} target={fiberTarget} color={null} />
        </View>
      </View>
    </Card>
  );
};
