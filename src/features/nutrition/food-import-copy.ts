import type { TFunction } from '@/i18n';
import type { NumberStyle } from '@/lib/number-format';

import { dateSpan, rowSpans, type FoodFile, type FoodImportPlan } from './food-import';

/** What the confirm is written with: the translator, the date preset and the number style. */
type FoodImportCopy = {
  t: TFunction;
  /** A 'YYYY-MM-DD' key in the lifter's date preset (`useDateFormat().dateKey`). */
  dateKey: (key: string) => string;
  style: NumberStyle;
};

/**
 * The food import's confirm, one fact a line: what lands and when (food, then water), what is
 * already logged, the lifter's own foods, recipes, saved meals and stars it adds, and the rows
 * that cannot be read with what a row needs. The same lines say why a file with nothing to write has nothing. Pure: no render
 * to test it.
 */
export const foodImportSummary = (
  plan: FoodImportPlan,
  file: FoodFile,
  { t, dateKey, style }: FoodImportCopy,
): string => {
  const lines: string[] = [];
  if (plan.entries.length) lines.push(t('foodData.confirmNew', { n: plan.entries.length }));
  if (plan.water.length) lines.push(t('foodData.confirmWater', { n: plan.water.length }));
  const span = dateSpan([...plan.entries, ...plan.water]);
  if (span) {
    lines.push(
      span.from === span.to
        ? t('foodData.confirmDay', { date: dateKey(span.from) })
        : t('foodData.confirmRange', { from: dateKey(span.from), to: dateKey(span.to) }),
    );
  }
  const skipped = plan.skipped + plan.waterSkipped;
  if (skipped) lines.push(t('foodData.confirmSkipped', { n: skipped }));
  if (plan.foods.length) lines.push(t('foodData.confirmFoods', { n: plan.foods.length }));
  if (plan.recipes.length) lines.push(t('foodsFile.confirmRecipes', { n: plan.recipes.length }));
  if (plan.meals.length) lines.push(t('foodsFile.confirmMeals', { n: plan.meals.length }));
  if (plan.favorites.length) {
    lines.push(t('foodsFile.confirmFavorites', { n: plan.favorites.length }));
  }
  if (file.invalidRows.length) {
    const { text, more } = rowSpans(file.invalidRows, style);
    const rows = more ? t('foodData.moreRows', { rows: text, n: more }) : text;
    lines.push(t('foodData.confirmBad', { rows }), '', t('foodData.badRowsHint'));
  }
  return lines.join('\n');
};
