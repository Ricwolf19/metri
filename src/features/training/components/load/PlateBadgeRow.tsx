import { Pressable, Text, View } from 'react-native';

import { MinusIcon } from '@/components/icons';
import { SHEET_GUTTER, ScrollRow } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

/**
 * Every badge's ONE width, loaded or not: the widest denomination loaded
 * ("1.25 ×9", or "1,25 ×9" — tabular figures, about 58 dp at
 * `CONTROL_FONT_SCALE`) beside the − slot. A count past 9 shrinks to fit
 * rather than widen its badge.
 */
export const PLATE_BADGE_WIDTH = 100;

/**
 * Around the − (a 24.5 dp disc, `h-7`): 44.5 dp to aim at, reaching into the
 * number only a few dp and into the gap after the badge.
 */
const MINUS_HIT_SLOP = 10;

/**
 * The rack as ONE row of badges, one per denomination: a tap on the number
 * loads a plate on the side; a loaded badge turns brand, shows its count
 * ("20 ×2") and a − in a slot kept for it (owner's call, 2026-12-01: the +
 * beside it was redundant, the number adds). Every badge is
 * `PLATE_BADGE_WIDTH` wide and the − slot stays empty, and inert, until a
 * plate goes on: nothing resizes, and the − never lands where the thumb was
 * adding. The unit is the section label's, not repeated on every badge.
 * Nothing appears below the row — a second "loaded" strip used to pop in and
 * push every control down the moment the first plate went on.
 */
export const PlateBadgeRow = ({
  options,
  counts,
  unit,
  onAdd,
  onRemove,
}: {
  /** Denominations in the display unit, largest first. */
  options: number[];
  /** Plates loaded on one side, per denomination. */
  counts: ReadonlyMap<number, number>;
  unit: Units;
  onAdd: (plate: number) => void;
  onRemove: (plate: number) => void;
}) => {
  const t = useT();
  const { num } = useNumberFormat();
  const { brand } = useTheme();
  return (
    // Straight in the weight sheet's form: it scrolls out to the sheet's edges.
    <ScrollRow bleed={SHEET_GUTTER}>
      {options.map((plate) => {
        const count = counts.get(plate) ?? 0;
        const on = count > 0;
        return (
          <View
            key={plate}
            testID={`plate-badge-${plate}`}
            style={{ width: PLATE_BADGE_WIDTH }}
            className={[
              'min-h-11 flex-row items-stretch rounded-full border',
              on ? 'border-brand/40 bg-brand/15' : 'border-ink-700 bg-ink-800',
            ].join(' ')}
          >
            <Pressable
              onPress={() => onAdd(plate)}
              accessibilityRole="button"
              accessibilityLabel={t('load.stackAdd', { plate, unit })}
              accessibilityValue={on ? { text: t('load.platesLoaded', { n: count }) } : undefined}
              className="min-w-0 flex-1 items-center justify-center pl-2"
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className={[
                  'text-sm font-sans-semibold tabular-nums',
                  on ? 'text-brand' : 'text-ink-300',
                ].join(' ')}
              >
                {num(plate)}
                {count > 1 ? ` ×${num(count)}` : ''}
              </Text>
            </Pressable>
            <View className="w-9 items-center justify-center">
              {on ? (
                <Pressable
                  onPress={() => onRemove(plate)}
                  hitSlop={MINUS_HIT_SLOP}
                  accessibilityRole="button"
                  accessibilityLabel={t('load.stackRemove', { plate, unit })}
                  className="h-7 w-7 items-center justify-center rounded-full bg-ink-900/60"
                >
                  <MinusIcon color={brand} size={14} />
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
    </ScrollRow>
  );
};
