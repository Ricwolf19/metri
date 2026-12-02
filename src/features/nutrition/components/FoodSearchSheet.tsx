import { FlashList } from '@shopify/flash-list';
import { useMemo, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { ControlledInput, useOpenKey, useSaveForm } from '@/components/form';
import { ChevronRightIcon, XIcon } from '@/components/icons';
import {
  Button,
  CARD_SLICE,
  EmptyState,
  Input,
  Sheet,
  SHEET_END,
  SheetForm,
  useSheetBleed,
} from '@/components/ui';
import { CONTROL_FONT_SCALE, META_TEXT } from '@/components/ui/typography';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useI18n, useT } from '@/i18n';
import { useDebounced } from '@/lib/useDebounced';
import { useTheme } from '@/theme/theme-context';

import { catalogFoodsFor } from '../catalog';
import { scale } from '../diary';
import { foodTitle, servingsFor, servingText } from '../food-log';
import { lineGrams } from '../food-lines';
import { customFoodsQuery } from '../food-log.repo';
import { fromCustom, searchFoods, sortFoods, type Food } from '../foods';
import type { FoodLine } from '../saved-meals.repo';
import { MacroStats } from './MacroStats';

/** A food picked at an amount: a line of a recipe or a saved meal. */
type PickedLine = FoodLine & { grams: number };

type Props = {
  visible: boolean;
  onClose: () => void;
  userId: string;
  /** What the sheet adds to ("Add an ingredient", "Add a food"). */
  title: string;
  /** Under the grams field: what the amount means here (raw, for a recipe). */
  gramsHint?: string;
  /** A food not to offer: a recipe's own food, which cannot be its own ingredient. */
  exclude?: string | null;
  onAdd: (line: PickedLine) => void;
};

const SEARCH_DEBOUNCE_MS = 150;

/**
 * A food and its weight, for a recipe's ingredients or a saved meal's foods: the catalogue and
 * the lifter's own foods searched as the add sheet searches them, then the grams (the food's
 * serving to start with) and what that amount holds. One sheet, two steps — never a second
 * sheet over it.
 */
export const FoodSearchSheet = ({ visible, onClose, title, ...props }: Props) => {
  const openKey = useOpenKey(visible);
  return (
    <Sheet visible={visible} onClose={onClose} title={title} snapPoints={['80%', '100%']} fill>
      <Body key={openKey} {...props} onDone={onClose} />
    </Sheet>
  );
};

const Body = ({
  userId,
  gramsHint,
  exclude,
  onAdd,
  onDone,
}: Omit<Props, 'visible' | 'onClose' | 'title'> & { onDone: () => void }) => {
  const [picked, setPicked] = useState<Food | null>(null);
  if (picked) {
    return (
      <AmountForm
        food={picked}
        hint={gramsHint}
        onBack={() => setPicked(null)}
        onAdd={(grams) => {
          onAdd({ foodId: picked.id, name: picked.name, grams, ...scale(picked, grams) });
          onDone();
        }}
      />
    );
  }
  return <SearchList userId={userId} exclude={exclude ?? null} onPick={setPicked} />;
};

const slice = (index: number, count: number): string =>
  [
    `border-x ${CARD_SLICE}`,
    index === 0 ? 'rounded-t-card border-t pt-1' : '',
    index === count - 1 ? 'rounded-b-card border-b pb-1' : '',
  ].join(' ');

const SearchList = ({
  userId,
  exclude,
  onPick,
}: {
  userId: string;
  exclude: string | null;
  onPick: (food: Food) => void;
}) => {
  const t = useT();
  const { locale } = useI18n();
  const { muted } = useTheme();
  const { inset: bleed } = useSheetBleed(true);
  const { data: custom } = useLiveQuery(customFoodsQuery(userId), [userId]);
  const foods = useMemo<Food[]>(
    () => [...custom.filter((f) => f.id !== exclude).map(fromCustom), ...catalogFoodsFor(locale)],
    [custom, exclude, locale],
  );
  const [query, setQuery] = useState('');
  const settled = useDebounced(query.trim(), SEARCH_DEBOUNCE_MS);
  const rows = useMemo(
    () => (settled ? searchFoods(foods, settled) : sortFoods(foods)),
    [foods, settled],
  );

  return (
    <View className="px-5" style={{ flex: 1, marginBottom: -bleed }}>
      <Input
        value={query}
        onChangeText={setQuery}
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
      <FlashList
        data={rows}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={{ paddingTop: 12, paddingBottom: SHEET_END + bleed }}
        ListEmptyComponent={<EmptyState hint={t('diary.noResults')} />}
        renderItem={({ item, index }) => {
          const title = foodTitle(item.name);
          const [serving] = servingsFor(item.servingG);
          const amount = serving ? servingText(serving, t) : '';
          const kcal = serving ? t('foodLog.kcal', { n: scale(item, serving.grams).kcal }) : '';
          return (
            <View className={slice(index, rows.length)}>
              <Pressable
                onPress={() => onPick(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${amount}, ${kcal}`}
                className={[
                  'min-h-11 flex-row items-center py-3',
                  index > 0 ? 'border-t border-ink-700' : '',
                ].join(' ')}
              >
                <View className="min-w-0 flex-1 pr-3">
                  <Text className="text-base text-ink-50" numberOfLines={2}>
                    {title.name}
                    {title.variant ? (
                      <Text className="text-ink-400"> ({title.variant})</Text>
                    ) : null}
                    {item.source === 'custom' ? (
                      <Text className="text-ink-400"> · {t('diary.mine')}</Text>
                    ) : null}
                  </Text>
                  <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} className={`mt-1 ${META_TEXT}`}>
                    {amount} · {kcal}
                  </Text>
                </View>
                <ChevronRightIcon color={muted} size={16} />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
};

const AmountForm = ({
  food,
  hint,
  onBack,
  onAdd,
}: {
  food: Food;
  hint?: string;
  onBack: () => void;
  onAdd: (grams: number) => void;
}) => {
  const t = useT();
  // `create`: one line per pick — a double tap on Add must not add it twice.
  const form = useSaveForm<{ grams: string }>({
    kind: 'create',
    defaultValues: { grams: String(food.servingG > 0 ? food.servingG : 100) },
    onSave: ({ grams }) => {
      const g = lineGrams(grams);
      if (g == null) return false;
      onAdd(g);
    },
  });
  const grams = lineGrams(useWatch({ control: form.control, name: 'grams' }));
  return (
    <SheetForm>
      <Text className="text-2xl font-sans-bold text-ink-50">{food.name}</Text>
      <View className="mt-4">
        <ControlledInput
          control={form.control}
          name="grams"
          rules={{ validate: (v) => lineGrams(v) != null }}
          label={t('foodPick.grams')}
          hint={hint}
          keyboardType="decimal-pad"
          maxLength={7}
          selectTextOnFocus
        />
      </View>
      <MacroStats
        className="mt-5"
        macros={grams == null ? null : scale(food, grams)}
        targets={null}
      />
      <View className="mt-5 gap-2">
        <Button
          label={t('foodPick.add')}
          variant="brand"
          size="lg"
          fullWidth
          disabled={!form.canSave}
          onPress={() => form.submit()}
        />
        <Button label={t('foodPick.back')} variant="ghost" fullWidth onPress={onBack} />
      </View>
    </SheetForm>
  );
};
