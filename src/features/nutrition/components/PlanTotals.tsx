import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Stat, StatRow } from '@/components/ui';
import { CONTROL_FONT_SCALE, HINT_TEXT, ITEM_TITLE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { targetGaps, type FittedPlan } from '../plans';
import type { Targets } from '../reports';
import { NutrientCell, NutrientHead, NutrientName } from './NutrientTable';

/**
 * What a day plan adds up to, its calories as the key number in the accent. Fitted to a phase,
 * it says to what and how (one factor, kitchen steps) and reads each of calories and the macros
 * against the phase's — signed, never coloured. As written, it says so and offers the phase that
 * would fit it. On the plan's page itself, under its heading, never in a card: the page is about
 * the one plan (owner's call, 2026-12-03).
 */
export const PlanTotals = ({
  fitted,
  targets,
}: {
  fitted: FittedPlan;
  targets: Targets | null;
}) => {
  const t = useT();
  const router = useRouter();
  const { num, signed } = useNumberFormat();
  const { totals } = fitted;

  return (
    <View>
      <View className="flex-row items-baseline">
        <Text
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="text-4xl font-sans-bold text-accent"
        >
          {num(Math.round(totals.kcal))}
        </Text>
        <Text className="ml-1.5 text-base text-ink-400">{t('diary.kcal')}</Text>
      </View>

      {targets ? (
        <>
          <Text className={`mt-1 ${ITEM_TITLE}`}>
            {t('food.planFitted', { kcal: num(Math.round(targets.kcal)) })}
          </Text>
          <Text className={`mt-1 ${HINT_TEXT}`}>
            {t('food.fitNote', {
              factor: num(fitted.factor, { maxDecimals: 2 }),
              kcal: num(Math.round(targets.kcal)),
            })}
          </Text>
          <View className="mt-4">
            <View className="flex-row gap-3 pb-2">
              <NutrientHead first>{t('reports.nutrient')}</NutrientHead>
              <NutrientHead>{t('food.planDay')}</NutrientHead>
              <NutrientHead>{t('food.yourTarget')}</NutrientHead>
              <NutrientHead>{t('reports.diff')}</NutrientHead>
            </View>
            {targetGaps(totals, targets).map((row) => (
              <View
                key={row.key}
                className="min-h-11 flex-row items-center gap-3 border-t border-ink-700 py-2"
              >
                <NutrientName nutrient={row.key} />
                <NutrientCell strong>{num(row.value)}</NutrientCell>
                <NutrientCell>{num(row.target)}</NutrientCell>
                <NutrientCell>{signed(row.diff)}</NutrientCell>
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          <StatRow className="mt-4">
            <Stat label={t('goal.protein')} value={num(Math.round(totals.proteinG))} unit="g" />
            <Stat label={t('goal.carbs')} value={num(Math.round(totals.carbsG))} unit="g" />
            <Stat label={t('goal.fat')} value={num(Math.round(totals.fatG))} unit="g" />
          </StatRow>
          {/* As written: an example day, and the way to make it the lifter's own. */}
          <View className="mt-5 border-t border-ink-700 pt-4">
            <Text className={ITEM_TITLE}>{t('food.fitTitleOne')}</Text>
            <Text className={`mt-1 ${HINT_TEXT}`}>{t('food.exampleNote')}</Text>
            <View className="mt-3">
              <Button
                label={t('goal.setUp')}
                variant="brandSoft"
                onPress={() => router.push('/body/goal')}
              />
            </View>
          </View>
        </>
      )}
    </View>
  );
};
