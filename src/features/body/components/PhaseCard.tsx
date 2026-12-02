import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Card, HoldButton } from '@/components/ui';
import { HINT_TEXT, LABEL_TEXT } from '@/components/ui/typography';
import type { BodyGoal } from '@/db/schema';
import { MacroStats } from '@/features/nutrition/components/MacroStats';
import { fromKg } from '@/features/training/progression';
import { useT } from '@/i18n';
import { announce } from '@/lib/announce';
import { settings } from '@/lib/storage';

import { endGoal } from '../body-goals.repo';

type Props = { goal: BodyGoal; currentWeek: number };

/** The running phase: what it is, how fast, how far in — and the targets it set. */
export const PhaseCard = ({ goal, currentWeek }: Props) => {
  const t = useT();
  const router = useRouter();
  const units = settings.getUnits();
  const week = Math.min(goal.durationWeeks, currentWeek + 1);

  return (
    <Card>
      <View className="flex-row items-center justify-between">
        <Text className="min-w-0 flex-1 pr-3 text-lg font-sans-bold text-ink-50">
          {t(`goal.phase.${goal.phase}`)}
        </Text>
        <Text className={`shrink-0 ${LABEL_TEXT}`}>
          {t('goal.weekOf', { n: week, total: goal.durationWeeks })}
        </Text>
      </View>
      {goal.rateKgPerWeek !== 0 ? (
        <Text className="mt-1 text-sm text-ink-300">
          {t(goal.rateKgPerWeek < 0 ? 'goal.losing' : 'goal.gaining', {
            n: fromKg(Math.abs(goal.rateKgPerWeek), units),
            unit: units,
          })}
        </Text>
      ) : (
        <Text className="mt-1 text-sm text-ink-300">{t('goal.holding')}</Text>
      )}

      <MacroStats
        className="mt-5"
        macros={{
          kcal: goal.targetKcal,
          proteinG: goal.proteinG,
          carbsG: goal.carbsG,
          fatG: goal.fatG,
        }}
        wholeGrams
      />
      <Text className={`mt-4 ${HINT_TEXT}`}>{t('goal.carbsLever')}</Text>

      <View className="mt-5 gap-2">
        <Button
          label={t('goal.openCalendar')}
          variant="secondary"
          onPress={() => router.push('/body/calendar')}
        />
        <HoldButton
          label={t('goal.end')}
          onComplete={() => {
            endGoal(goal.id);
            announce(t('goal.ended'));
          }}
        />
      </View>
    </Card>
  );
};
