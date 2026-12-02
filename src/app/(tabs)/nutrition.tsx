import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Button, Deferred, FadeInUp, SCREEN_GUTTER, SectionLabel } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { PhaseCard } from '@/features/body/components/PhaseCard';
import { StartPhaseCard } from '@/features/body/components/StartPhaseCard';
import { TargetsRefreshCard } from '@/features/body/components/TargetsRefreshCard';
import { WeightVsTargetCard } from '@/features/body/components/WeightVsTargetCard';
import { bodyweightNow, useBodyLog } from '@/features/body/useBodyLog';
import { addDays } from '@/features/body/weekly';
import { DayTotalsCard } from '@/features/nutrition/components/DayTotalsCard';
import { EnergyCard } from '@/features/nutrition/components/EnergyCard';
import { FoodDataCard } from '@/features/nutrition/components/FoodDataCard';
import { MealBlock } from '@/features/nutrition/components/MealBlock';
import { NutritionReports } from '@/features/nutrition/components/NutritionReports';
import { StepArrows } from '@/features/nutrition/components/StepArrows';
import { WaterQuickAdd } from '@/features/nutrition/components/WaterQuickAdd';
import { MEALS } from '@/features/nutrition/diary';
import { NUTRITION_JUMPS } from '@/features/nutrition/jumps';
import { NUTRITION_MANUALS } from '@/features/nutrition/manuals';
import { buildFoodPrompt } from '@/features/nutrition/food-prompt';
import { useDiary } from '@/features/nutrition/useDiary';
import { ManualButton } from '@/features/manuals/ManualButton';
import { NearbyLinks } from '@/features/nearby/NearbyLinks';
import { AiPromptCard } from '@/features/plan/AiPromptCard';
import { useT } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';

/**
 * Nutrition, top to bottom (owner's call, 2026-12-02: the phase and its targets up, the
 * reports last). With no phase running, START YOUR PHASE leads, right under the header: every
 * target on the tab comes from one. TODAY is what gets used daily: the day's totals against the
 * phase, its water, its meals. PHASE & TARGETS hold what sets the targets: the phase and the
 * energy it starts from. YOUR FOOD DATA is a tool kept out of the day's way, and the REPORTS, a
 * week at a time, close the tab. The body log that judges all of it lives on the Progress tab.
 */
const Nutrition = () => {
  const t = useT();
  const router = useRouter();
  const { user } = useAuth();
  const { dateKey } = useDateFormat();
  const userId = user?.id ?? '';
  const log = useBodyLog(userId, user?.sex ?? null);
  // Null follows today; set only once the user steps to another day.
  const [picked, setPicked] = useState<string | null>(null);
  const date = picked ?? log.today;
  const diary = useDiary(userId, date);

  if (!user) return null;

  const goal = log.goal;
  const targets = goal
    ? { kcal: goal.targetKcal, proteinG: goal.proteinG, carbsG: goal.carbsG, fatG: goal.fatG }
    : null;
  const isToday = date === log.today;
  const thisWeekRow = log.calendar.find((r) => r.week === log.currentWeek) ?? null;
  const weightKg = bodyweightNow(log, user.weightKg);
  const step = (days: number) => {
    const next = addDays(date, days);
    setPicked(next >= log.today ? null : next);
  };

  return (
    <TabScreen
      title={t('nutrition.title')}
      subtitle={t('nutrition.subtitle')}
      jump={NUTRITION_JUMPS}
    >
      {/* No phase yet: the way into one leads, since every target below comes from it. */}
      {goal ? null : (
        <FadeInUp>
          <StartPhaseCard />
        </FadeInUp>
      )}

      <FadeInUp>
        {/* The section's title IS the day it shows: "Today", or the day stepped back to. */}
        <SectionLabel
          className={goal ? 'mt-2' : undefined}
          label={isToday ? t('diary.today') : dateKey(date)}
          anchor="today"
          info={<ManualButton manual={NUTRITION_MANUALS.today} />}
          right={
            <StepArrows
              onPrev={() => step(-1)}
              onNext={() => step(1)}
              nextDisabled={isToday}
              prevLabel={t('diary.prevDay')}
              nextLabel={t('diary.nextDay')}
              reset={isToday ? null : { label: t('diary.today'), onPress: () => setPicked(null) }}
            />
          }
        />
        <DayTotalsCard totals={diary.totals} targets={targets} />
      </FadeInUp>

      <FadeInUp delay={60}>
        <View className="mt-3 gap-3">
          <WaterQuickAdd userId={user.id} date={date} weightKg={weightKg} />
          {MEALS.map((meal) => (
            <MealBlock
              key={meal}
              meal={meal}
              entries={diary.meals[meal]}
              userId={user.id}
              date={date}
            />
          ))}
          <Button
            label={t('food.openIdeas')}
            variant="secondary"
            onPress={() => router.push('/food/ideas')}
          />
        </View>
      </FadeInUp>

      {/* Below the fold: mounted once the tab has painted, a frame apart. */}
      <Deferred order={0} fallback={null}>
        <SectionLabel
          label={t('nutrition.phaseSection')}
          hint={t('nutrition.phaseSectionHint')}
          anchor="phase"
          info={<ManualButton manual={NUTRITION_MANUALS.phase} />}
        />
        <View className="gap-3">
          {goal ? (
            <>
              <PhaseCard goal={goal} currentWeek={log.currentWeek} />
              {/* A re-run TDEE never rewrites a running phase silently: it is offered here. */}
              <TargetsRefreshCard goal={goal} weightKg={weightKg} />
              <View className="mt-2">
                <Text className="text-sm font-sans-semibold text-ink-200">
                  {t('goal.thisWeek')}
                </Text>
                <Text className="mb-2 mt-0.5 text-xs leading-5 text-ink-400">
                  {t('goal.thisWeekHint')}
                </Text>
                <WeightVsTargetCard row={thisWeekRow} />
              </View>
            </>
          ) : null}
          {/* With no phase the way in leads the tab; the energy one starts from stays here. */}
          <EnergyCard />
        </View>
        {/* A dietitian near you, with or without a phase: a Maps search, nothing sent. */}
        <NearbyLinks places={['nutritionist']} bleed={SCREEN_GUTTER} className="mt-4" />
      </Deferred>

      {/* The diary in and out: a tool, kept out of the day's way. */}
      <Deferred order={1} fallback={null}>
        <SectionLabel label={t('foodData.title')} hint={t('foodData.hint')} anchor="foodData" />
        <View className="gap-3">
          <FoodDataCard userId={user.id} />
          <AiPromptCard
            tell={t('foodData.aiStepTell')}
            bring={t('foodData.aiStepImport', { button: t('foodData.import') })}
            prompt={buildFoodPrompt}
          />
        </View>
      </Deferred>

      {/* The week read back, last (owner's call, 2026-12-02). */}
      <Deferred order={2} fallback={null}>
        <NutritionReports userId={user.id} today={log.today} targets={targets} />
      </Deferred>
    </TabScreen>
  );
};

export default Nutrition;
