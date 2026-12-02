import { Pressable, Text, View } from 'react-native';

import { ChevronDownIcon, ChevronRightIcon, InfoCircleIcon, SearchIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { CONTROL_FONT_SCALE, HINT_TEXT, ITEM_TITLE, META_TEXT } from '@/components/ui/typography';
import { useT, type TFunction } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { scale } from '../diary';
import { foodTitle } from '../food-log';
import type { DraftAmount, DraftNote, MealTextItem } from '../meal-text';

/** A draft's amount in words: "2 pieces (100 g)", "1 serving (158 g)", "200 g". */
const draftAmountText = (amount: DraftAmount, t: TFunction): string => {
  const g = amount.grams;
  if (amount.by === 'grams') return t('foodLog.gramsAmount', { g });
  if (amount.by === 'serving') {
    return amount.count === 1
      ? t('foodLog.oneServing', { g })
      : t('mealText.servings', { n: amount.count, g });
  }
  return amount.count === 1
    ? t(`mealText.unit.${amount.measure}One`, { g })
    : t(`mealText.unit.${amount.measure}`, { n: amount.count, g });
};

const NOTE_KEY = {
  partial: 'mealText.notePartial',
  unit: 'mealText.noteUnit',
} as const satisfies Record<DraftNote, string>;

type Props = {
  item: MealTextItem;
  /** Not the first row: a hairline above it. */
  divided: boolean;
  /** The row, or an unmatched item's "Search for it": pick the food. */
  onPick: () => void;
  /** The amount: change it in the food's detail. */
  onAmount: () => void;
};

/**
 * One food of a described meal, as the add sheet lists one: the food's name, its amount in lime
 * with a ▾ (the food's detail changes it), its calories, then the words it came from and, when
 * it is worth a second look, why — in words beside a glyph, never a colour alone. The row picks
 * another food. Words that found nothing say so and offer the search.
 */
export const MealDraftRow = ({ item, divided, onPick, onAmount }: Props) => {
  const t = useT();
  const { brand, muted } = useTheme();
  const said = t('mealText.said', { text: item.text });
  const frame = ['px-5 py-3', divided ? 'border-t border-ink-700' : ''].join(' ');

  if (item.kind === 'unmatched') {
    return (
      <View className={frame}>
        <Text className={ITEM_TITLE}>{said}</Text>
        <Text className={`mt-0.5 ${META_TEXT}`}>{t('mealText.notFound')}</Text>
        <View className="mt-2 self-start">
          <Button
            label={t('mealText.searchFor')}
            // Several words may find nothing: each search names its own.
            accessibilityLabel={`${t('mealText.searchFor')}: ${said}`}
            variant="secondary"
            leftIcon={<SearchIcon color={brand} size={16} />}
            onPress={onPick}
          />
        </View>
      </View>
    );
  }

  const title = foodTitle(item.food.name);
  const amount = draftAmountText(item.amount, t);
  const kcal = scale(item.food, item.amount.grams).kcal;
  const changeAmount = t('mealText.changeAmount');

  return (
    <Pressable
      onPress={onPick}
      accessibilityRole="button"
      accessibilityLabel={t('mealText.draftA11y', { food: item.food.name, amount, kcal })}
      accessibilityHint={item.notes.map((n) => t(NOTE_KEY[n])).join(' ') || undefined}
      accessibilityActions={[{ name: 'activate' }, { name: 'amount', label: changeAmount }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'amount') onAmount();
        else onPick();
      }}
      className={`min-h-11 flex-row items-center active:bg-ink-700 ${frame}`}
    >
      <View className="min-w-0 flex-1 pr-3">
        <Text className={ITEM_TITLE} numberOfLines={2}>
          {title.variant ? `${title.name} (${title.variant})` : title.name}
          {item.food.source === 'custom' ? ` · ${t('diary.mine')}` : ''}
        </Text>
        <View className="mt-1 flex-row flex-wrap items-center">
          <Pressable
            onPress={onAmount}
            hitSlop={{ top: 14, bottom: 14, left: 6, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`${amount}. ${changeAmount}`}
            className="mr-2 flex-row items-center"
          >
            <Text
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              className="text-sm font-sans-semibold text-accent"
            >
              {amount}
            </Text>
            <ChevronDownIcon color={brand} size={14} />
          </Pressable>
          <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} className={META_TEXT}>
            {t('foodLog.kcal', { n: kcal })}
          </Text>
        </View>
        <Text className={`mt-1 ${HINT_TEXT}`} numberOfLines={2}>
          {said}
        </Text>
        {item.notes.map((note) => (
          <View key={note} className="mt-1 flex-row items-start gap-1.5">
            <View className="mt-0.5">
              <InfoCircleIcon color={muted} size={14} />
            </View>
            <Text className={`flex-1 ${HINT_TEXT}`}>{t(NOTE_KEY[note])}</Text>
          </View>
        ))}
      </View>
      <ChevronRightIcon color={muted} size={16} />
    </Pressable>
  );
};
