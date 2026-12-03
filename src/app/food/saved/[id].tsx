import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';

import { ControlledInput, useSaveForm } from '@/components/form';
import { TopBar } from '@/components/TopBar';
import {
  Button,
  EmptyState,
  HoldButton,
  Screen,
  ScreenLead,
  SectionLabel,
  useToast,
  useUnsavedGuard,
} from '@/components/ui';
import { LEAD_TEXT } from '@/components/ui/typography';
import type { SavedMeal, SavedMealItem } from '@/db/schema';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAuth } from '@/features/auth/auth-context';
import { FoodLinesCard } from '@/features/nutrition/components/FoodLinesCard';
import { FoodSearchSheet } from '@/features/nutrition/components/FoodSearchSheet';
import { MacroStats } from '@/features/nutrition/components/MacroStats';
import { mealOf, sumTotals } from '@/features/nutrition/diary';
import { addMealEntries } from '@/features/nutrition/food-log.repo';
import {
  draftFromLine,
  lineFromDraft,
  linesFromDrafts,
  type LineDraft,
} from '@/features/nutrition/food-lines';
import {
  deleteSavedMeal,
  lineOf,
  MAX_MEAL_ITEMS,
  savedMealItemsQuery,
  savedMealQuery,
  updateSavedMeal,
} from '@/features/nutrition/saved-meals.repo';
import { useOnePress } from '@/features/nutrition/useOnePress';
import { useT } from '@/i18n';
import { announce } from '@/lib/announce';
import { haptic } from '@/lib/haptics';

type Draft = { name: string; items: LineDraft[] };

/**
 * A saved meal: its name and its foods, each at the amount it is logged with — change one, drop
 * one, add one — and, opened from the add sheet (`date` and `meal`), the way to log what is shown
 * to that meal. What was logged from it before keeps its own entries.
 */
const SavedMealScreen = () => {
  const t = useT();
  const { user } = useAuth();
  const { id, date, meal } = useLocalSearchParams<{ id: string; date?: string; meal?: string }>();
  const userId = user?.id ?? '';
  // Deps: the user resolves after mount (`useLiveQuery`'s rule).
  const { data: rows } = useLiveQuery(savedMealQuery(userId, id ?? ''), [userId, id]);
  const { data: all } = useLiveQuery(savedMealItemsQuery(userId), [userId]);
  // The meal as last seen: deleting it here must not unmount the form mid-leave.
  const [kept, setKept] = useState<SavedMeal | null>(null);
  if (rows[0] && rows[0] !== kept) setKept(rows[0]);

  if (!user) return null;
  const saved = rows[0] ?? kept;
  if (!saved) {
    return (
      <Screen contentClassName="px-5" header={<TopBar showBack title={t('savedMeal.title')} />}>
        <Text className="mt-8 text-sm text-ink-300">{t('savedMeal.gone')}</Text>
      </Screen>
    );
  }
  return (
    <SavedMealForm
      key={saved.id}
      userId={user.id}
      saved={saved}
      items={all.filter((i) => i.savedMealId === saved.id)}
      logTo={date && meal ? { date, meal: mealOf(meal) } : null}
    />
  );
};

const SavedMealForm = ({
  userId,
  saved,
  items,
  logTo,
}: {
  userId: string;
  saved: SavedMeal;
  items: SavedMealItem[];
  logTo: { date: string; meal: ReturnType<typeof mealOf> } | null;
}) => {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const [picking, setPicking] = useState(false);
  const added = useRef(0);
  const once = useOnePress();

  const form = useSaveForm<Draft>({
    defaultValues: {
      name: saved.name,
      items: items.map((item, i) => draftFromLine(lineOf(item), `i${i}`)),
    },
    // The row keys are the screen's: a food removed and added back is no change.
    normalize: (v) => ({ name: v.name.trim(), items: v.items.map((d) => ({ ...d, key: '' })) }),
    onSave: (v) => {
      const lines = linesFromDrafts(v.items);
      if (!lines) return false;
      updateSavedMeal(userId, saved.id, v.name, lines);
      announce(t('savedMeal.updated'));
    },
  });
  const guard = useUnsavedGuard({ dirty: form.isDirty, onSave: form.saveNow });

  const lines = useWatch({ control: form.control, name: 'items' });
  const ready = linesFromDrafts(lines);
  const totals = sumTotals(lines.flatMap((d) => lineFromDraft(d) ?? []));
  const setLines = (next: LineDraft[]) =>
    form.setValue('items', next, { shouldDirty: true, shouldValidate: true });

  const logIt = () => {
    if (!logTo || !ready) return;
    // Once per press (a double tap logged the meal twice). What is shown is what gets logged:
    // the foods at the amounts on screen.
    once(() => {
      addMealEntries(userId, { date: logTo.date, meal: logTo.meal, items: ready });
      haptic('confirm');
      // The diary it lands in is behind this screen.
      toast.success(t('foodLog.addedTo', { meal: t(`diary.meal.${logTo.meal}`) }));
      router.back();
    });
  };

  return (
    <Screen
      scroll
      contentClassName="px-5 pb-10"
      header={<TopBar showBack title={t('savedMeal.title')} />}
      footer={
        <View className="gap-2">
          {logTo ? (
            <Button
              label={t('diary.addTo', { meal: t(`diary.meal.${logTo.meal}`) })}
              variant="brand"
              fullWidth
              disabled={!ready}
              onPress={logIt}
            />
          ) : null}
          <Button
            label={t('editor.save')}
            variant={logTo ? 'secondary' : 'brand'}
            fullWidth
            // The foods are checked here: a list has no field of its own to hold a rule.
            disabled={!form.canSave || !ready}
            onPress={() => form.submit()}
          />
        </View>
      }
    >
      <ScreenLead text={t('savedMeal.lead')} />

      {/* A form: the screen is its container. The name is its heading's one field and the
          totals one row, both on the page; the foods, a list, are one card (owner's call,
          2026-12-03). */}
      <SectionLabel label={t('savedMeal.name')} className="mt-2" />
      <ControlledInput
        control={form.control}
        name="name"
        rules={{ validate: (v) => v.trim().length >= 1 }}
        accessibilityLabel={t('savedMeal.name')}
        maxLength={60}
      />

      <SectionLabel label={t('savedMeal.foods')} hint={t('savedMeal.foodsHint')} />
      {lines.length ? (
        <FoodLinesCard
          lines={lines}
          onGrams={(i, text) =>
            setLines(lines.map((d, j) => (j === i ? { ...d, grams: text } : d)))
          }
          onRemove={(i) => setLines(lines.filter((_, j) => j !== i))}
        />
      ) : (
        <EmptyState hint={t('savedMeal.needsFood')} />
      )}
      {lines.length < MAX_MEAL_ITEMS ? (
        <View className="mt-3">
          <Button
            label={t('savedMeal.addFood')}
            variant="secondary"
            onPress={() => setPicking(true)}
          />
        </View>
      ) : null}

      <MacroStats className="mt-6" macros={lines.length ? totals : null} />

      <Text className={`mt-6 ${LEAD_TEXT}`}>{t('foodLines.deleteNote')}</Text>
      <View className="mt-4">
        <HoldButton
          label={t('savedMeal.delete')}
          onComplete={() => {
            deleteSavedMeal(userId, saved.id);
            announce(t('savedMeal.deleted'));
            guard.leave(() => router.back());
          }}
        />
      </View>

      <FoodSearchSheet
        visible={picking}
        onClose={() => setPicking(false)}
        userId={userId}
        title={t('savedMeal.addFood')}
        onAdd={(line) => {
          added.current += 1;
          setLines([...lines, draftFromLine(line, `a${added.current}`)]);
        }}
      />
    </Screen>
  );
};

export default SavedMealScreen;
