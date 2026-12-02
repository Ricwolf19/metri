import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Button, Deferred, FadeInUp, SCREEN_GUTTER, SectionLabel } from '@/components/ui';
import { HINT_TEXT, ITEM_TITLE } from '@/components/ui/typography';
import { useAuth } from '@/features/auth/auth-context';
import { PhaseCard } from '@/features/body/components/PhaseCard';
import { StartPhaseCard } from '@/features/body/components/StartPhaseCard';
import { TargetsRefreshCard } from '@/features/body/components/TargetsRefreshCard';
import { WeightVsTargetCard } from '@/features/body/components/WeightVsTargetCard';
import { bodyweightNow, useBodyLog } from '@/features/body/useBodyLog';
import { addDays } from '@/features/body/weekly';
import { CopyEntriesSheet } from '@/features/nutrition/components/CopyDaysSheet';
import { DayTotalsCard } from '@/features/nutrition/components/DayTotalsCard';
import { EnergyCard } from '@/features/nutrition/components/EnergyCard';
import { FoodDataCard } from '@/features/nutrition/components/FoodDataCard';
import { FoodStreak } from '@/features/nutrition/components/FoodStreak';
import { MealBlock } from '@/features/nutrition/components/MealBlock';
import { NutritionReports } from '@/features/nutrition/components/NutritionReports';
import { StepArrows } from '@/features/nutrition/components/StepArrows';
import { WaterQuickAdd } from '@/features/nutrition/components/WaterQuickAdd';
import { copyBounds } from '@/features/nutrition/copy-days';
import { MEALS } from '@/features/nutrition/diary';
import { NUTRITION_JUMPS, NUTRITION_JUMPS_NO_PHASE } from '@/features/nutrition/jumps';
import { NUTRITION_MANUALS } from '@/features/nutrition/manuals';
import { buildFoodPrompt } from '@/features/nutrition/food-prompt';
import { buildFoodsPrompt } from '@/features/nutrition/foods-prompt';
import { useDiary, usePhaseTargets } from '@/features/nutrition/useDiary';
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
  // The day before, for an empty meal's "Same as yesterday".
  const before = useDiary(userId, addDays(date, -1));
  const targets = usePhaseTargets(userId);
  const [copyingDay, setCopyingDay] = useState(false);

  if (!user) return null;

  const goal = log.goal;
  const isToday = date === log.today;
  // A copy may land up to a month ahead (`copy-days.ts`), so the stepper walks that far too: a
  // day ahead is planned, titled by its date like a day back. Today stays the reset.
  const lastDay = copyBounds(log.today).to;
  const thisWeekRow = log.calendar.find((r) => r.week === log.currentWeek) ?? null;
  const weightKg = bodyweightNow(log, user.weightKg);
  const step = (days: number) => {
    const next = addDays(date, days);
    setPicked(next === log.today ? null : next > lastDay ? lastDay : next);
  };

  return (
    <TabScreen
      title={t('nutrition.title')}
      subtitle={t('nutrition.subtitle')}
      jump={goal ? NUTRITION_JUMPS : NUTRITION_JUMPS_NO_PHASE}
    >
      {/* No phase yet: the way into one leads, since every target below comes from it, and it
          is all the tab says about phases until one runs (owner's call, 2026-12-02). */}
      {goal ? null : (
        <FadeInUp>
          <StartPhaseCard weightKg={weightKg} />
          {/* A dietitian near you: a Maps search, nothing sent. */}
          <NearbyLinks places={['nutritionist']} bleed={SCREEN_GUTTER} className="mt-4" />
        </FadeInUp>
      )}

      <FadeInUp>
        {/* The section's title IS the day it shows: "Today", or the day stepped to. */}
        <SectionLabel
          className={goal ? 'mt-2' : undefined}
          label={isToday ? t('diary.today') : dateKey(date)}
          anchor="today"
          info={<ManualButton manual={NUTRITION_MANUALS.today} />}
          right={
            <StepArrows
              onPrev={() => step(-1)}
              onNext={() => step(1)}
              nextDisabled={date >= lastDay}
              prevLabel={t('diary.prevDay')}
              nextLabel={t('diary.nextDay')}
              reset={isToday ? null : { label: t('diary.today'), onPress: () => setPicked(null) }}
            />
          }
        />
        <DayTotalsCard totals={diary.totals} targets={targets} />
        <FoodStreak userId={user.id} today={log.today} />
      </FadeInUp>

      <FadeInUp delay={60}>
        <View className="mt-3 gap-3">
          <WaterQuickAdd userId={user.id} date={date} weightKg={weightKg} />
          {MEALS.map((meal) => (
            <MealBlock
              key={meal}
              meal={meal}
              entries={diary.meals[meal]}
              previous={before.meals[meal]}
              userId={user.id}
              date={date}
            />
          ))}
          <Button
            label={t('food.openIdeas')}
            variant="secondary"
            onPress={() => router.push('/food/ideas')}
          />
          {diary.entries.length ? (
            <Button label={t('foodCopy.day')} variant="ghost" onPress={() => setCopyingDay(true)} />
          ) : null}
        </View>
        <CopyEntriesSheet
          visible={copyingDay}
          onClose={() => setCopyingDay(false)}
          userId={user.id}
          entries={diary.entries}
          from={date}
          lead={t('foodCopy.leadDay')}
        />
      </FadeInUp>

      {/* Below the fold: mounted once the tab has painted, a frame apart. The phase's own
          section exists only while one runs; before that the start card above holds it. */}
      {goal ? (
        <Deferred order={0} fallback={null}>
          <SectionLabel
            label={t('nutrition.phaseSection')}
            hint={t('nutrition.phaseSectionHint')}
            anchor="phase"
            info={<ManualButton manual={NUTRITION_MANUALS.phase} />}
          />
          <View className="gap-3">
            <PhaseCard goal={goal} currentWeek={log.currentWeek} />
            {/* A re-run TDEE never rewrites a running phase silently: it is offered here. */}
            <TargetsRefreshCard goal={goal} weightKg={weightKg} />
            <View className="mt-2">
              <Text className={ITEM_TITLE}>{t('goal.thisWeek')}</Text>
              <Text className={`mb-2 mt-0.5 ${HINT_TEXT}`}>{t('goal.thisWeekHint')}</Text>
              <WeightVsTargetCard row={thisWeekRow} />
            </View>
            <EnergyCard />
          </View>
          {/* A dietitian near you: a Maps search, nothing sent. */}
          <NearbyLinks places={['nutritionist']} bleed={SCREEN_GUTTER} className="mt-4" />
        </Deferred>
      ) : null}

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
          {/* Own foods and recipes from a recipe text or a list of products: the same import. */}
          <AiPromptCard
            title={t('foodsFile.aiTitle')}
            lead={t('foodsFile.aiLead')}
            tell={t('foodsFile.aiStepTell')}
            bring={t('foodsFile.aiStepImport', { button: t('foodData.import') })}
            prompt={buildFoodsPrompt}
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
