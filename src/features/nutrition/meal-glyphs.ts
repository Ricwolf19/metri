import type { ComponentType } from 'react';

import {
  CoffeeIcon,
  CookieIcon,
  CutleryIcon,
  MoonIcon,
  SunIcon,
  type IconProps,
} from '@/components/icons';
import type { Meal } from '@/db/schema';

/**
 * A glyph per meal, a time of day each, drawn before its name where meals are
 * picked from a row (the meal ideas' filter, the meal a worked example is
 * logged to): at a glance it says what the options are, before the words.
 */
export const MEAL_GLYPH: Record<Meal, ComponentType<IconProps>> = {
  breakfast: CoffeeIcon,
  lunch: SunIcon,
  dinner: MoonIcon,
  snack: CookieIcon,
  other: CutleryIcon,
};
