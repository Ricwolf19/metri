import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChevronRightIcon, PlusIcon } from '@/components/icons';
import { Card } from '@/components/ui';
import { CARD_TITLE, META_TEXT } from '@/components/ui/typography';
import type { FoodLog, Meal } from '@/db/schema';
import { useI18n, useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import { mealColor } from '../colors';
import { sumTotals } from '../diary';
import { useCatalogLookup } from '../catalog';
import { entryLabel } from '../foods';
import { AddFoodSheet } from './AddFoodSheet';
import { FoodDetailSheet, type DetailTarget } from './FoodDetailSheet';

type Props = { meal: Meal; entries: FoodLog[]; userId: string; date: string };

/** One meal: its running calories, what was logged, and the way to add more. Its dot is the
 * meal's colour in the week's split by meal. The + opens the food search over the diary
 * (`AddFoodSheet`); an entry opens its own detail — its label, its amount and meal to change,
 * and the hold that removes it. */
export const MealBlock = ({ meal, entries, userId, date }: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const lookup = useCatalogLookup();
  const { num } = useNumberFormat();
  const { brand, muted } = useTheme();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<DetailTarget | null>(null);
  const kcal = Math.round(sumTotals(entries).kcal);
  const mealName = t(`diary.meal.${meal}`);

  return (
    <Card className="gap-0 py-3">
      <View className="flex-row items-center justify-between">
        <View
          className="mr-2.5 h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: mealColor(meal) }}
        />
        <Text className={`min-w-0 flex-1 pr-3 ${CARD_TITLE}`}>{mealName}</Text>
        <View className="shrink-0 flex-row items-center gap-3">
          {entries.length ? <Text className={META_TEXT}>{num(kcal)} kcal</Text> : null}
          <Pressable
            onPress={() => setAdding(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('diary.addTo', { meal: mealName })}
            className="h-8 w-8 items-center justify-center rounded-full border border-brand/30 bg-brand/10"
          >
            <PlusIcon color={brand} size={16} />
          </Pressable>
        </View>
      </View>

      {entries.map((e) => {
        const name = entryLabel(e, lookup, locale);
        const kcalText = num(Math.round(e.kcal));
        return (
          <Pressable
            key={e.id}
            onPress={() => setOpen({ kind: 'entry', entry: e })}
            accessibilityRole="button"
            accessibilityLabel={t('foodLog.entryA11y', { food: name, kcal: kcalText })}
            className="mt-2 min-h-11 flex-row items-center border-t border-ink-700 pt-2 active:opacity-80"
          >
            <View className="min-w-0 flex-1 pr-2">
              <Text className="text-sm text-ink-50" numberOfLines={1}>
                {name}
              </Text>
              <Text className="text-[11px] text-ink-400">
                {e.grams != null ? `${num(Math.round(e.grams))} g · ` : ''}
                {t('diary.macroLine', {
                  p: Math.round(e.proteinG),
                  c: Math.round(e.carbsG),
                  f: Math.round(e.fatG),
                })}
              </Text>
            </View>
            <Text className="mr-2 text-sm font-sans-semibold text-ink-50">{kcalText}</Text>
            <ChevronRightIcon color={muted} size={16} />
          </Pressable>
        );
      })}

      <AddFoodSheet
        visible={adding}
        onClose={() => setAdding(false)}
        userId={userId}
        date={date}
        meal={meal}
      />
      <FoodDetailSheet
        userId={userId}
        target={open}
        meal={meal}
        onClose={() => setOpen(null)}
        onLeave={(href: Href) => {
          setOpen(null);
          router.push(href);
        }}
      />
    </Card>
  );
};
