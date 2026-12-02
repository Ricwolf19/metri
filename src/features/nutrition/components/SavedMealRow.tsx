import { Pressable, Text, View } from 'react-native';

import { CheckIcon, ChevronRightIcon, PlusIcon } from '@/components/icons';
import { CARD_SLICE } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { sumTotals } from '../diary';
import { targetShare } from '../food-log';
import type { FoodLine } from '../saved-meals.repo';

type Props = {
  name: string;
  items: readonly FoodLine[];
  /** The meal it would be added to, for the + button's name. */
  mealName: string;
  targetKcal: number | null;
  /** Opens the saved meal (its foods, to change or log). */
  onOpen: () => void;
  /** Logs every food of it now, staying in the list. */
  onLog: () => void;
  logged: boolean;
  index: number;
  count: number;
};

/** Row `index` of `count` as a slice of one card, as `FoodRow` draws its rows. */
const slice = (index: number, count: number): string =>
  [
    `border-x ${CARD_SLICE}`,
    index === 0 ? 'rounded-t-card border-t pt-1' : '',
    index === count - 1 ? 'rounded-b-card border-b pb-1' : '',
  ].join(' ');

/**
 * A saved meal in the add sheet's My foods: its name, how many foods and their calories (with
 * their share of the day's target), a + that logs all of it at once and stays, and the row
 * itself opening the meal.
 */
export const SavedMealRow = ({
  name,
  items,
  mealName,
  targetKcal,
  onOpen,
  onLog,
  logged,
  index,
  count,
}: Props) => {
  const t = useT();
  const { brand, muted } = useTheme();
  const kcal = Math.round(sumTotals(items).kcal);
  const pct = targetShare(kcal, targetKcal);
  const line = [
    items.length === 1
      ? t('foodCopy.sourceLineOne', { kcal })
      : t('foodCopy.sourceLine', { n: items.length, kcal }),
    pct == null ? null : t('foodLog.ofTarget', { pct }),
  ]
    .filter(Boolean)
    .join(' · ');
  const logLabel = t('savedMeal.logA11y', { name, meal: mealName });

  return (
    <View className={slice(index, count)}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${line}`}
        accessibilityActions={[{ name: 'activate' }, { name: 'log', label: logLabel }]}
        onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'log' ? onLog() : onOpen())}
        className={[
          'min-h-11 flex-row items-center py-3',
          index > 0 ? 'border-t border-ink-700' : '',
        ].join(' ')}
      >
        <View className="min-w-0 flex-1 pr-3">
          <Text className="text-base text-ink-50" numberOfLines={2}>
            {name}
          </Text>
          <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} className="mt-1 text-sm text-ink-400">
            {line}
          </Text>
        </View>
        <Pressable
          onPress={onLog}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={logLabel}
          className="mr-2 h-8 w-8 items-center justify-center rounded-full border border-brand/30 bg-brand/10"
        >
          {logged ? <CheckIcon color={brand} size={16} /> : <PlusIcon color={brand} size={16} />}
        </Pressable>
        <ChevronRightIcon color={muted} size={16} />
      </Pressable>
    </View>
  );
};
