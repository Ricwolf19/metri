import { useMemo } from 'react';

import { useLiveQuery } from '@/db/useLiveQuery';
import { useI18n } from '@/i18n';

import { customFoodsQuery } from './food-log.repo';
import { fromCatalog, fromCustom, searchFoods, type Food } from './foods';
import { FOODS } from './foods.data';
import type { FoodPortion, MealTextCatalog } from './meal-text';

const NO_PORTIONS: readonly FoodPortion[] = [];

/**
 * What a described meal is read against: the lifter's own foods and the catalogue, searched as
 * the add sheet searches them (`searchFoods`), behind answers kept per query — a keystroke
 * re-reads the whole text, and only the words that changed are looked up again.
 *
 * The catalogue names no household measure yet, so a count is the food's servings; once its
 * foods carry their portions they reach the parser through `portions` here (`measureOf` reads
 * a portion's words into its measure), and "una taza de arroz" becomes a cup.
 */
export const useMealTextCatalog = (userId: string): MealTextCatalog => {
  const { locale } = useI18n();
  const { data: custom } = useLiveQuery(customFoodsQuery(userId), [userId]);
  return useMemo(() => {
    const foods: Food[] = [...custom.map(fromCustom), ...FOODS.map((f) => fromCatalog(f, locale))];
    const answers = new Map<string, readonly Food[]>();
    return {
      locale,
      search: (query) => {
        let hits = answers.get(query);
        if (!hits) {
          hits = searchFoods(foods, query);
          answers.set(query, hits);
        }
        return hits;
      },
      portions: () => NO_PORTIONS,
    };
  }, [custom, locale]);
};
