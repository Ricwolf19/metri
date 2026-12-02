import { FlashList } from '@shopify/flash-list';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChevronDownIcon, XIcon, type IconProps } from '@/components/icons';
import {
  Button,
  EmptyState,
  Input,
  OptionSheet,
  SegmentedControl,
  SHEET_END,
  useSheetBleed,
} from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import type { Meal } from '@/db/schema';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useI18n, useT } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';
import { useDebounced } from '@/lib/useDebounced';
import { useTodayKey } from '@/lib/useTodayKey';
import { useTheme } from '@/theme/theme-context';

import { catalogFoodsFor } from '../catalog';
import { MEALS } from '../diary';
import { portionLabels, servingsFor } from '../food-log';
import { customFoodsQuery, recentFoodIds } from '../food-log.repo';
import { fromCustom, searchFoods, sortFoods, type Food } from '../foods';
import { packagedFoodById } from '../packaged';
import { FoodRow } from './FoodRow';

/** The tiles a search with no result offers: make the missing food, or log its numbers. */
const NO_RESULT_ACTIONS: ReadonlySet<string> = new Set(['new', 'quick']);

/** A tile over the list: a way to log that is not a food from the list. */
export type QuickAction = {
  key: string;
  label: string;
  Icon: ComponentType<IconProps>;
  onPress: () => void;
};

type Tab = 'history' | 'search' | 'mine';

type Props = {
  userId: string;
  date: string;
  /** The meal an entry goes to; the header switches it. */
  meal: Meal;
  onMealChange: (meal: Meal) => void;
  /** The phase's calories, for each row's share; null with no phase. */
  targetKcal: number | null;
  actions: readonly QuickAction[];
  /** A row tapped: the food's detail, at the amount the row shows. */
  onOpen: (food: Food, grams: number) => void;
  /** A row's +: log that amount now. */
  onLog: (food: Food, grams: number) => void;
  /**
   * Inside a `<Sheet fill>`, as its last child: the list runs through the sheet's bottom safe
   * area to the physical edge (`sheet-bottom.tsx`), as `ExerciseList inSheet` does.
   */
  inSheet?: boolean;
};

/** Foods the History tab offers, newest first: enough for a fortnight of usual meals. */
const HISTORY_SIZE = 30;
/** The search re-filters after this pause in the typing. */
const SEARCH_DEBOUNCE_MS = 150;
/** How long a row's + reads as a check after logging. */
const LOGGED_MS = 1500;

type Row = { food: Food; last: number | null };

/**
 * Choosing what was eaten, as a food diary's search does: the meal it goes to (▾ switches it),
 * the search, the ways to log without a list (`actions`), then History (what this lifter logged,
 * newest first, at the amount they had), Search (the catalogue and their own foods, A to Z until
 * a word is typed) and My foods. Everything under the search is ONE virtualized list, so the
 * picker must sit in a bounded parent: a non-scroll `Screen` or a `<Sheet fill>` (`inSheet`).
 */
export const FoodPicker = ({
  userId,
  date,
  meal,
  onMealChange,
  targetKcal,
  actions,
  onOpen,
  onLog,
  inSheet = false,
}: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const { dateKey } = useDateFormat();
  const today = useTodayKey();
  const { brand, muted } = useTheme();
  const { inset: bleed } = useSheetBleed(inSheet);

  const { data: custom } = useLiveQuery(customFoodsQuery(userId), [userId]);
  const mine = useMemo(() => custom.map(fromCustom), [custom]);
  // The whole catalogue, loaded on the picker's first open and kept (`catalog.ts`).
  const foods = useMemo<Food[]>(() => [...mine, ...catalogFoodsFor(locale)], [mine, locale]);
  const history = useMemo<Row[]>(() => {
    const byId = new Map(foods.map((f) => [f.id, f]));
    return recentFoodIds(userId, HISTORY_SIZE).flatMap((r) => {
      // A scanned product (`off:<code>`) is in no list: the extract resolves it.
      const food = byId.get(r.foodId) ?? packagedFoodById(r.foodId);
      return food ? [{ food, last: r.grams }] : [];
    });
  }, [foods, userId]);

  const [tab, setTab] = useState<Tab>(() => (history.length ? 'history' : 'search'));
  const [query, setQuery] = useState('');
  const settled = useDebounced(query.trim(), SEARCH_DEBOUNCE_MS);
  const [choosingMeal, setChoosingMeal] = useState(false);
  /** Each row's amount, as an index into its `servingsFor`, per tab. */
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [logged, setLogged] = useState<string | null>(null);
  const loggedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (loggedTimer.current) clearTimeout(loggedTimer.current);
    },
    [],
  );

  const rows = useMemo<Row[]>(() => {
    if (tab === 'history') {
      if (!settled) return history;
      const hits = new Set(
        searchFoods(
          history.map((r) => r.food),
          settled,
        ).map((f) => f.id),
      );
      return history.filter((r) => hits.has(r.food.id));
    }
    const pool = tab === 'mine' ? mine : foods;
    const list = settled ? searchFoods(pool, settled) : tab === 'mine' ? pool : sortFoods(pool);
    return list.map((food) => ({ food, last: null }));
  }, [tab, settled, history, mine, foods]);

  const type = (text: string) => {
    // Typing is looking for something new: History holds only what was eaten before.
    if (!query.trim() && text.trim() && tab === 'history') setTab('search');
    setQuery(text);
  };

  const logRow = (key: string, food: Food, grams: number) => {
    onLog(food, grams);
    setLogged(key);
    if (loggedTimer.current) clearTimeout(loggedTimer.current);
    loggedTimer.current = setTimeout(() => setLogged(null), LOGGED_MS);
  };

  const mealName = t(`diary.meal.${meal}`);
  const searching = settled.length > 0;

  const empty = () => {
    if (tab === 'history' && !searching) return <EmptyState hint={t('diary.noRecent')} />;
    if (tab === 'mine' && !searching) return <EmptyState hint={t('foodLog.noMine')} />;
    return (
      <View className="gap-3">
        <EmptyState hint={t('diary.noResults')} />
        <View className="flex-row gap-2">
          {/* Nothing matched: what makes the food that is missing, or logs its numbers. */}
          {actions
            .filter((a) => NO_RESULT_ACTIONS.has(a.key))
            .map((a) => (
              <View key={a.key} className="flex-1">
                <Button label={a.label} variant="secondary" onPress={a.onPress} />
              </View>
            ))}
        </View>
      </View>
    );
  };

  return (
    <View style={bleed ? { flex: 1, marginBottom: -bleed } : { flex: 1 }}>
      <View className="mb-3 flex-row items-center">
        <Pressable
          onPress={() => setChoosingMeal(true)}
          accessibilityRole="button"
          accessibilityLabel={t('foodLog.mealSwitch', { meal: mealName })}
          className="min-h-11 min-w-0 shrink flex-row items-center"
        >
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="shrink text-xl font-sans-bold text-ink-50"
          >
            {mealName}
          </Text>
          <View className="ml-1.5">
            <ChevronDownIcon color={brand} size={20} />
          </View>
        </Pressable>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="ml-auto shrink-0 pl-3 text-sm text-ink-400"
        >
          {date === today ? t('diary.today') : dateKey(date)}
        </Text>
      </View>

      <Input
        value={query}
        onChangeText={type}
        search={t('foodLog.search')}
        autoCorrect={false}
        maxLength={40}
        rightSlot={
          query ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('foodLog.clearSearch')}
            >
              <XIcon color={muted} size={18} />
            </Pressable>
          ) : undefined
        }
      />

      <View className="mt-3">
        <SegmentedControl
          segments={[
            { value: 'history', label: t('foodLog.tabHistory') },
            { value: 'search', label: t('foodLog.tabSearch') },
            { value: 'mine', label: t('foodLog.tabMine') },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      <FlashList
        data={rows}
        keyExtractor={(r) => r.food.id}
        extraData={{ picks, logged, targetKcal }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        // No stretch overscroll: while it relaxes it takes the next touch (root AGENTS.md).
        overScrollMode="never"
        contentContainerStyle={{ paddingBottom: (inSheet ? SHEET_END : 40) + bleed }}
        ListHeaderComponent={
          searching ? (
            <View className="h-3" />
          ) : (
            // The ways to log without the list (`actions`, built by `FoodLogger`), three to a
            // row: a sixth tile lands on a second row instead of squeezing the labels.
            <View className="mb-3 mt-3 flex-row flex-wrap gap-2">
              {actions.map(({ key, label, Icon, onPress }) => (
                <Pressable
                  key={key}
                  onPress={onPress}
                  accessibilityRole="button"
                  className="min-h-16 grow basis-[30%] items-center justify-center rounded-card border border-ink-600 bg-ink-800 px-2 py-3 active:bg-ink-700"
                >
                  <Icon color={brand} size={22} />
                  <Text
                    maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                    className="mt-1.5 text-center text-sm font-sans-semibold text-ink-100"
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )
        }
        ListEmptyComponent={empty()}
        ListFooterComponent={
          tab !== 'mine' && rows.length ? (
            <Text className="mt-6 text-center text-xs leading-4 text-ink-400">
              {t('diary.dataCredit')}
            </Text>
          ) : null
        }
        renderItem={({ item, index }) => {
          const key = `${tab}:${item.food.id}`;
          const servings = servingsFor(
            item.food.servingG,
            item.last,
            portionLabels(item.food.portions, locale),
          );
          const at = (picks[key] ?? 0) % servings.length;
          const serving = servings[at];
          return (
            <FoodRow
              food={item.food}
              serving={serving}
              canCycle={servings.length > 1}
              onCycle={() => setPicks((p) => ({ ...p, [key]: at + 1 }))}
              targetKcal={targetKcal}
              onOpen={() => onOpen(item.food, serving.grams)}
              onLog={() => logRow(key, item.food, serving.grams)}
              logged={logged === key}
              index={index}
              count={rows.length}
            />
          );
        }}
      />

      <OptionSheet
        visible={choosingMeal}
        onClose={() => setChoosingMeal(false)}
        label={t('foodLog.mealPick')}
        items={MEALS.map((m) => ({ value: m, label: t(`diary.meal.${m}`) }))}
        value={meal}
        onChange={onMealChange}
      />
    </View>
  );
};
