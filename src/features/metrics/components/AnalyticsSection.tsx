import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { ActivityIcon, FlameIcon, HistoryIcon } from '@/components/icons';
import {
  Card,
  CARD_GUTTER,
  ChipRow,
  ChoiceCarousel,
  EmptyState,
  SectionLabel,
  SegmentedControl,
  type ChipItem,
  type ChoiceCard,
  type Segment,
} from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { BodyMap } from '@/features/training/components/BodyMap';
import { MapLegend, type MapView } from '@/features/training/components/MapLegend';
import {
  MuscleDetailSheet,
  type MuscleDetail,
} from '@/features/training/components/MuscleDetailSheet';
import { balanceFill, fatigueFill, recencyFill } from '@/features/training/muscle-colors';
import {
  headShares,
  muscleBalance,
  muscleFatigue,
  muscleStrength,
  WEEKLY_SET_TARGET,
  type MuscleIndex,
} from '@/features/training/muscle-load';
import type { MuscleHead } from '@/features/training/muscles';
import { exerciseNames, loadedSets, muscleIndex } from '@/features/training/stats.repo';
import { useT } from '@/i18n';
import { DAY_MS, dayStartMs } from '@/lib/date';
import { useFocusRead } from '@/lib/useFocusRead';
import { useTodayKey } from '@/lib/useTodayKey';
import { useTheme } from '@/theme/theme-context';

type Window = '7' | '30' | '90';

/** A read that lands within this never dims the map: a dim that flashes for a
 * frame or two is the very flicker the busy state exists to replace. */
const BUSY_DELAY_MS = 120;

/**
 * Where the work is landing: the body map, its three views over one window,
 * and the drilldown behind a tapped muscle. On a fresh install the map still
 * draws, with an empty state naming what fills it in, rather than a blank page
 * that looks broken.
 */
export const AnalyticsSection = () => {
  const t = useT();
  const theme = useTheme();
  const { user } = useAuth();
  const today = useTodayKey();

  const [view, setView] = useState<MapView>('balance');
  const [side, setSide] = useState<'front' | 'back'>('front');
  // The window the control shows answers the tap at once; the window the
  // numbers are READ for follows in a transition. A three-month read takes
  // long enough to feel, so the map dims meanwhile and then every number lands
  // together, never the old sets against the new window's target.
  const [days, setDays] = useState<Window>('30');
  const [readDays, setReadDays] = useState<Window>('30');
  const [reading, startReading] = useTransition();
  const pickWindow = (next: Window) => {
    setDays(next);
    startReading(() => setReadDays(next));
  };
  const [openHeads, setOpenHeads] = useState<MuscleHead[]>([]);

  const busy = useSharedValue(0);
  useEffect(() => {
    busy.value = reading
      ? withDelay(BUSY_DELAY_MS, withTiming(1, { duration: 150 }))
      : withTiming(0, { duration: 120 });
  }, [reading, busy]);
  const mapStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.6 * busy.value }));
  const spinnerStyle = useAnimatedStyle(() => ({ opacity: busy.value }));

  const userId = user?.id ?? '';
  const windowDays = Number(readDays);
  // Day-anchored, so a window is the same object all day.
  const since = useMemo(
    () => new Date(dayStartMs(today) - windowDays * DAY_MS),
    [today, windowDays],
  );

  const index: MuscleIndex = useMemo(() => muscleIndex(), []);
  const names = useMemo(() => exerciseNames(), []);
  // A synchronous read, refreshed after each return to the tab (`useFocusRead`),
  // never during the transition that brings it in.
  const sets = useFocusRead(
    useCallback(() => (userId ? loadedSets(userId, since) : []), [userId, since]),
  );

  const weeks = windowDays / 7;
  const balance = useMemo(() => muscleBalance(sets, index, weeks), [sets, index, weeks]);
  const fatigue = useMemo(() => muscleFatigue(sets, index), [sets, index]);
  const strength = useMemo(() => muscleStrength(sets, index), [sets, index]);

  /** One fill per head for the current view, plus the weight used to resolve
   * heads that share a drawn region. */
  const fills = useMemo(() => {
    const out = new Map<MuscleHead, { color: string; weight: number }>();
    for (const b of balance) {
      const f = fatigue.find((x) => x.head === b.head)!;
      const s = strength.find((x) => x.head === b.head)!;
      if (view === 'balance') {
        out.set(b.head, { color: balanceFill(theme, b.status), weight: b.sets });
      } else if (view === 'fatigue') {
        out.set(b.head, { color: fatigueFill(theme, f.index), weight: f.index });
      } else {
        out.set(b.head, {
          color: recencyFill(theme, s.daysSince),
          weight: s.daysSince == null ? -1 : 1 / (s.daysSince + 1),
        });
      }
    }
    return out;
  }, [balance, fatigue, strength, view, theme]);

  /** Per-head drilldown, including which exercises produced the volume. */
  const details = useMemo(() => {
    const perHead = new Map<MuscleHead, Map<string, number>>();
    for (const set of sets) {
      // Same attribution the fills use — one rule, so the two cannot disagree.
      for (const [head] of headShares(index.get(set.exerciseId))) {
        const byExercise = perHead.get(head) ?? new Map<string, number>();
        byExercise.set(set.exerciseId, (byExercise.get(set.exerciseId) ?? 0) + 1);
        perHead.set(head, byExercise);
      }
    }

    const out = new Map<MuscleHead, MuscleDetail>();
    for (const b of balance) {
      out.set(b.head, {
        balance: b,
        fatigue: fatigue.find((x) => x.head === b.head)!,
        strength: strength.find((x) => x.head === b.head)!,
        exercises: [...(perHead.get(b.head) ?? new Map())]
          .map(([id, count]) => ({ id, name: names.get(id) ?? id, sets: count }))
          .sort((a, c) => c.sets - a.sets),
      });
    }
    return out;
  }, [sets, index, names, balance, fatigue, strength]);

  if (!user) return null;

  const hasSets = sets.length > 0;

  const viewCards: ChoiceCard<MapView>[] = [
    {
      value: 'balance',
      label: t('stats.balance'),
      caption: t('stats.balanceCaption'),
      Icon: ActivityIcon,
    },
    {
      value: 'fatigue',
      label: t('stats.fatigue'),
      caption: t('stats.fatigueCaption'),
      Icon: FlameIcon,
    },
    {
      value: 'strength',
      label: t('stats.strength'),
      caption: t('stats.strengthCaption'),
      Icon: HistoryIcon,
    },
  ];
  const sideSegments: Segment<'front' | 'back'>[] = [
    { value: 'front', label: t('stats.front') },
    { value: 'back', label: t('stats.back') },
  ];
  const windowChips: ChipItem<Window>[] = [
    { value: '7', label: t('stats.windowWeek') },
    { value: '30', label: t('stats.windowMonth') },
    { value: '90', label: t('stats.windowQuarter') },
  ];

  return (
    <>
      <SectionLabel label={t('stats.bodyMap')} className="mt-0" />
      <Card>
        <ChoiceCarousel items={viewCards} value={view} onChange={setView} bleed={CARD_GUTTER} />
        {/* What the chosen view reads, right under the choice. */}
        <Text className="mt-3 text-xs leading-5 text-ink-400">
          {view === 'balance'
            ? t('stats.balanceHint', { min: WEEKLY_SET_TARGET.min, max: WEEKLY_SET_TARGET.max })
            : view === 'fatigue'
              ? t('stats.fatigueHint')
              : t('stats.strengthHint')}
        </Text>
        <View className="mt-3">
          <ChipRow items={windowChips} value={days} onChange={pickWindow} bleed={CARD_GUTTER} />
        </View>

        <View className="mt-4" accessibilityState={{ busy: reading }}>
          <Animated.View style={mapStyle}>
            <BodyMap
              fills={fills}
              side={side}
              sex={user.sex ?? null}
              onPressRegion={setOpenHeads}
            />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={spinnerStyle}
            className="absolute inset-0 items-center justify-center"
          >
            <ActivityIndicator color={theme.brand} />
          </Animated.View>
        </View>

        <View className="mt-3 w-52 self-center">
          <SegmentedControl size="sm" value={side} segments={sideSegments} onChange={setSide} />
        </View>

        <View className="mt-4">
          <MapLegend view={view} />
        </View>

        {/* The map is tappable and nothing else says so. */}
        <Text className="mt-3 text-xs leading-5 text-accent">{t('stats.tapMuscle')}</Text>

        {hasSets ? null : (
          <View className="mt-3">
            <EmptyState hint={t('stats.emptyMap')} />
          </View>
        )}
      </Card>

      <MuscleDetailSheet heads={openHeads} details={details} onClose={() => setOpenHeads([])} />
    </>
  );
};
