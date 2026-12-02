import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Card, Stat } from '@/components/ui';
import { BODY_TEXT, HINT_TEXT } from '@/components/ui/typography';
import { useAuth } from '@/features/auth/auth-context';
import { fromKg } from '@/features/training/progression';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useUnits } from '@/lib/useUnits';

import { suggestPhase } from '../phase';

type Props = {
  /** The weight a phase would plan on (`bodyweightNow`), or null before any weigh-in. */
  weightKg: number | null;
};

/**
 * The way into a phase while none is running, at the top of the Nutrition tab (owner's
 * call, 2026-12-02): every target the tab reads its day against comes from one, so it
 * leads until there is one — and with no phase it is ALL the tab says about phases, built
 * on the numbers a phase starts from: the weight it plans on, maintenance calories and body
 * fat, with the phase they suggest. A missing number says where to get it before the four
 * steps ask for it. Its title is a heading, so a screen reader can jump to it.
 */
export const StartPhaseCard = ({ weightKg }: Props) => {
  const t = useT();
  const router = useRouter();
  const { user } = useAuth();
  const { units } = useUnits();
  const { num } = useNumberFormat();

  const tdee = user?.tdee ?? null;
  const bodyFatPct = user?.bodyFatPct ?? null;
  const suggestion = suggestPhase({ sex: user?.sex ?? null, bodyFatPct });

  return (
    <Card className="mt-2">
      <Text accessibilityRole="header" className="text-lg font-sans-bold text-ink-50">
        {t('goal.emptyTitle')}
      </Text>
      <Text className={`mt-1 ${BODY_TEXT}`}>{t('goal.emptyBody')}</Text>

      <View className="mt-4 flex-row gap-3">
        <Stat
          label={t('goal.startWeight')}
          value={weightKg == null ? '—' : num(fromKg(weightKg, units))}
          unit={weightKg == null ? undefined : units}
        />
        <Stat
          label={t('goal.startMaintenance')}
          value={tdee == null ? '—' : num(Math.round(tdee))}
          unit={tdee == null ? undefined : 'kcal'}
        />
        <Stat
          label={t('goal.startBodyFat')}
          value={bodyFatPct == null ? '—' : num(Math.round(bodyFatPct * 10) / 10)}
          unit={bodyFatPct == null ? undefined : '%'}
        />
      </View>

      {suggestion ? (
        <Text className={`mt-3 ${HINT_TEXT}`}>
          {t('goal.startSuggested', { phase: t(`goal.phase.${suggestion.phase}`) })}
        </Text>
      ) : null}
      {weightKg == null ? (
        <Text className={`mt-3 ${HINT_TEXT}`}>{t('goal.startNeedsWeight')}</Text>
      ) : null}

      <View className="mt-4 gap-2">
        {tdee == null ? (
          <>
            <Text className={HINT_TEXT}>{t('goal.needsTdee')}</Text>
            <Button
              label={t('home.openBmr')}
              variant="secondary"
              onPress={() => router.push('/calculators/tdee')}
            />
          </>
        ) : null}
        <Button label={t('goal.setUp')} variant="brand" onPress={() => router.push('/body/goal')} />
      </View>
    </Card>
  );
};
