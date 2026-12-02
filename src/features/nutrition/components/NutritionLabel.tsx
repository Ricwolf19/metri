import { Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { CONTROL_FONT_SCALE, META_TEXT } from '@/components/ui/typography';
import { useT, type TranslationKey } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { scale, type Totals } from '../diary';
import { kilojoules } from '../food-log';
import type { Per100 } from '../foods';

/** One column of the label: what an amount holds, fiber null where nobody said it. */
type Column = { head: string; totals: Totals; fiber: number | null };

type Props = {
  /** The amount on screen, in grams; null for an entry nobody weighed (a quick add). */
  grams: number | null;
  /** What that amount holds. */
  totals: Totals;
  /** Fiber when known; null reads "—" (a quick add never asks for it). */
  fiber: number | null;
  /** What 100 g holds, for the second column; null when there is no weight to scale by. */
  per100: Per100 | null;
};

const ROWS: { key: keyof Totals; name: TranslationKey; indent?: boolean }[] = [
  { key: 'proteinG', name: 'goal.protein' },
  { key: 'carbsG', name: 'foodLog.carbs' },
  { key: 'fiberG', name: 'diary.fiber', indent: true },
  { key: 'fatG', name: 'goal.fat' },
];

const Cell = ({ children, sub }: { children: string; sub?: string }) => (
  <View className="flex-1 items-end">
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.75}
      maxFontSizeMultiplier={CONTROL_FONT_SCALE}
      className="text-sm text-ink-50"
    >
      {children}
    </Text>
    {sub ? (
      <Text numberOfLines={1} maxFontSizeMultiplier={CONTROL_FONT_SCALE} className={META_TEXT}>
        {sub}
      </Text>
    ) : null}
  </View>
);

/**
 * The food's nutrition label, as a package prints one: energy in kcal and kJ, protein,
 * carbohydrates with their fiber under them, fat — for the amount on screen and per 100 g. Only
 * what metri records is listed: the catalogue and the lifter's own foods carry no sugar,
 * saturated fat or sodium, and an invented 0 would read as a measured one.
 */
export const NutritionLabel = ({ grams, totals, fiber, per100 }: Props) => {
  const t = useT();
  const { num } = useNumberFormat();
  const columns: Column[] = [
    {
      head: grams != null ? t('foodLog.gramsAmount', { g: grams }) : t('foodLog.thisEntry'),
      totals,
      fiber,
    },
  ];
  // The 100 g column only adds something when the amount is not 100 g already.
  if (per100 && grams !== 100) {
    columns.push({
      head: t('foodLog.gramsAmount', { g: 100 }),
      totals: scale(per100, 100),
      // A fiber nobody stated for the amount is not known per 100 g either.
      fiber: fiber == null ? null : per100.fiberG,
    });
  }
  const grams1 = (g: number | null) => (g == null ? '—' : `${num(g, { maxDecimals: 1 })} g`);

  return (
    <Card className="gap-0 py-3">
      <View className="flex-row items-end gap-3 pb-2">
        <Text
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="flex-[1.4] font-mono-medium text-[10px] uppercase tracking-wider text-ink-300"
        >
          {t('foodLog.amount')}
        </Text>
        {columns.map((c) => (
          <Text
            key={c.head}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="flex-1 text-right font-mono-medium text-[10px] uppercase tracking-wider text-ink-300"
          >
            {c.head}
          </Text>
        ))}
      </View>

      <View className="min-h-11 flex-row items-center gap-3 border-t border-ink-700 py-2">
        <Text className="flex-[1.4] text-sm font-sans-semibold text-ink-100">
          {t('foodLog.energy')}
        </Text>
        {columns.map((c) => (
          <Cell key={c.head} sub={`${num(kilojoules(c.totals.kcal))} kJ`}>
            {`${num(Math.round(c.totals.kcal))} kcal`}
          </Cell>
        ))}
      </View>

      {ROWS.map((row) => (
        <View
          key={row.key}
          className="min-h-11 flex-row items-center gap-3 border-t border-ink-700 py-2"
        >
          <Text
            className={[
              'flex-[1.4] text-sm',
              row.indent ? 'pl-4 text-ink-300' : 'font-sans-semibold text-ink-100',
            ].join(' ')}
          >
            {t(row.name)}
          </Text>
          {columns.map((c) => (
            <Cell key={c.head}>{grams1(row.key === 'fiberG' ? c.fiber : c.totals[row.key])}</Cell>
          ))}
        </View>
      ))}
    </Card>
  );
};
