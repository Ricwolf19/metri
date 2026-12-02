import type { FoodLog } from '@/db/schema';
import type { TFunction } from '@/i18n';
import type { LocaleCode } from '@/lib/storage';

import type { LabelExtras, Per100, Portion } from './foods';
import { portionText } from './portions';

/**
 * The pure half of logging a food — what the add sheet's rows and the food detail write and
 * compute. The writes are `food-log.repo.ts`.
 */

/**
 * A name as a row shows it: the food, and its variant in parentheses. The catalogue writes the
 * variant after the first comma ("White rice, raw", "Atún, enlatado en agua"); a name without one
 * stays whole.
 */
export const foodTitle = (name: string): { name: string; variant: string | null } => {
  const at = name.indexOf(',');
  const head = at > 0 ? name.slice(0, at).trim() : '';
  const tail = at > 0 ? name.slice(at + 1).trim() : '';
  return head && tail ? { name: head, variant: tail } : { name, variant: null };
};

/**
 * Food ids most recently logged, newest first, each once at the amount last logged (100 g when
 * none was) — what people eat is mostly what they ate last week, so this list is the fastest path
 * to an entry. `rows` are `recentEntriesQuery`'s, newest first.
 */
export const recentFoods = (
  rows: readonly { foodId: string | null; grams: number | null }[],
  limit: number,
): { foodId: string; grams: number }[] => {
  const seen = new Map<string, number>();
  for (const r of rows) {
    if (seen.size >= limit) break;
    if (r.foodId && !seen.has(r.foodId)) seen.set(r.foodId, r.grams ?? 100);
  }
  return [...seen].map(([foodId, grams]) => ({ foodId, grams }));
};

/**
 * An amount a row offers: the food's own serving ("1 serving (158 g)"), one of its household
 * portions ("1 cup (240 g)", `label` in the app's language) or plain grams.
 */
export type Serving = { grams: number; named: boolean; label?: string };

/** A household portion as the screens show it: its weight and its description in the app's language. */
export type PortionLabel = { grams: number; label: string };

/** A food's household portions in the app's language (`portionText`), lightest first. */
export const portionLabels = (
  portions: readonly Portion[] | undefined,
  locale: LocaleCode,
): PortionLabel[] =>
  (portions ?? []).map((p) => ({ grams: p.grams, label: portionText(p.text, locale) }));

/** How many household portions a row's ▾ cycles through; the detail lists them all. */
const ROW_PORTIONS = 4;

const tenth = (n: number): number => Math.round(n * 10) / 10;

/**
 * The amounts a row cycles through, the first being its default: what was logged last time (the
 * History tab), the food's serving, its first household portions, and 100 g — each amount once,
 * named as a portion when one weighs that much ("1 cup (240 g)"), else as the food's serving. A
 * serving of exactly 100 g is just "100 g".
 */
export const servingsFor = (
  servingG: number,
  lastGrams?: number | null,
  portions: readonly PortionLabel[] = [],
): Serving[] => {
  const named = servingG > 0 && servingG !== 100 ? tenth(servingG) : null;
  const shown = portions.slice(0, ROW_PORTIONS);
  const out: Serving[] = [];
  for (const raw of [lastGrams ?? null, servingG, ...shown.map((p) => p.grams), 100]) {
    if (raw == null || !Number.isFinite(raw) || raw <= 0) continue;
    const grams = tenth(raw);
    if (out.some((s) => s.grams === grams)) continue;
    const label = portions.find((p) => tenth(p.grams) === grams)?.label;
    out.push(label ? { grams, named: true, label } : { grams, named: grams === named });
  }
  return out;
};

export const servingText = (serving: Serving, t: TFunction): string =>
  serving.label
    ? t('foodLog.portionAmount', { portion: serving.label, g: serving.grams })
    : serving.named
      ? t('foodLog.oneServing', { g: serving.grams })
      : t('foodLog.gramsAmount', { g: serving.grams });

/**
 * A value's share of its daily target as a whole percent ("443 kcal (18%)"), or null with no
 * target to measure against — then nothing is shown, never a made-up 0 %.
 */
export const targetShare = (value: number, target: number | null | undefined): number | null =>
  target != null && target > 0 && Number.isFinite(value)
    ? Math.round((Math.max(0, value) / target) * 100)
    : null;

/** How the detail's amount is counted: servings of the food, or grams. */
export type AmountUnit = 'serving' | 'g';

/** The grams an amount means, to a tenth; null for an amount that is not one. */
export const gramsFor = (
  amount: number | null,
  unit: AmountUnit,
  servingG: number,
): number | null => {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return null;
  const grams = tenth(unit === 'serving' ? amount * servingG : amount);
  return grams > 0 ? grams : null;
};

/**
 * The label's extras for an amount: each known value scaled from its per-100 g (sugars and
 * saturated fat to a tenth of a gram, sodium to the milligram); unknown stays null.
 */
export const scaleExtras = (per100: LabelExtras, grams: number): LabelExtras => {
  const k = Math.max(0, grams) / 100;
  const at = (v: number | null, round: (n: number) => number) => (v == null ? null : round(v * k));
  return {
    sugarsG: at(per100.sugarsG, tenth),
    satFatG: at(per100.satFatG, tenth),
    sodiumMg: at(per100.sodiumMg, Math.round),
  };
};

/** Energy as a label prints it beside the calories: kJ, 4.184 to the kcal. */
export const kilojoules = (kcal: number): number => Math.round(kcal * 4.184);

type Snapshot = Pick<
  FoodLog,
  'foodId' | 'grams' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG'
>;

/**
 * What 100 g of a LOGGED entry holds, to change its amount: the food behind it while it is known
 * (the catalogue, the lifter's own food), else the entry's own snapshot divided out — a deleted
 * own food or an imported row still rescales. Null for a quick add: it has no weight to scale.
 */
export const entryBasis = (entry: Snapshot, food: Per100 | null): Per100 | null => {
  if (food) return food;
  if (entry.grams == null || entry.grams <= 0) return null;
  const k = 100 / entry.grams;
  return {
    kcal: entry.kcal * k,
    proteinG: entry.proteinG * k,
    carbsG: entry.carbsG * k,
    fatG: entry.fatG * k,
    fiberG: entry.fiberG * k,
  };
};

/**
 * An entry's fiber, or null when nobody ever said it: a quick add never asks for fiber and an
 * imported row may leave it out, both storing 0 — shown as "—", never as a measured zero. A food
 * behind the entry means the 0 is the food's own.
 */
export const knownFiber = (entry: Pick<FoodLog, 'foodId' | 'fiberG'>): number | null =>
  entry.foodId == null && entry.fiberG === 0 ? null : entry.fiberG;
