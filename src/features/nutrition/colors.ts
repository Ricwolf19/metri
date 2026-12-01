import type { Meal } from '@/db/schema';
import { tokenHex } from '@/theme/tokens';

/**
 * Nutrition's series colours, ONE map per kind, from the tokens (`theme/tokens.ts`): a meal
 * keeps its colour from its block on Today to its slice of the week's split, and a macro from
 * its bar on Today to its band in the week's chart. Hue never carries the meaning alone: every
 * swatch sits beside its name.
 */
export const MEAL_TOKEN: Record<Meal, string> = {
  breakfast: '--meal-breakfast',
  lunch: '--meal-lunch',
  dinner: '--meal-dinner',
  snack: '--meal-snack',
  other: '--meal-other',
};

export type Macro = 'protein' | 'carbs' | 'fat';

export const MACRO_TOKEN: Record<Macro, string> = {
  protein: '--macro-protein',
  carbs: '--macro-carbs',
  fat: '--macro-fat',
};

export const WATER_TOKEN = '--water';

export const mealColor = (meal: Meal): string => tokenHex(MEAL_TOKEN[meal]);
export const macroColor = (macro: Macro): string => tokenHex(MACRO_TOKEN[macro]);
export const waterColor = (): string => tokenHex(WATER_TOKEN);
