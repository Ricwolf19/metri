import { numberText, type NumberStyle } from '@/lib/number-format';

/** The slots that name something already written — never a count — so never a number. */
type WrittenSlot = 'version' | 'year' | 'id' | 'code' | 'date' | 'time' | 'day' | 'when';

/**
 * What fills a string's `{slots}`. A number is grouped in the lifter's style, so a slot that
 * names something already written takes a string only: `{ year: 2026 }` is a type error, where
 * it would have read "2,026".
 */
export type TVars = Record<string, string | number> & Partial<Record<WrittenSlot, string>>;

/**
 * A dictionary string with its `{name}` slots filled. A NUMBER is written in the lifter's style
 * (`numberText`: grouped from 1,000, the style's decimal, its own decimals kept), so a count or a
 * total handed to `t` reads like every other number on the screen. Anything already written —
 * a weight with its rounding, a year, an id — goes in as a string and is left as it is.
 */
export const interpolate = (
  template: string,
  vars: TVars | undefined,
  style: NumberStyle,
): string => {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    // Own keys only: `in` also finds what every object inherits ("{constructor}").
    if (!Object.hasOwn(vars, name)) return match;
    const value = vars[name];
    return typeof value === 'number' ? numberText(value, style) : value;
  });
};
