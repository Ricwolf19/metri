import { View } from 'react-native';

import type { Units } from '@/lib/storage';
import { useTheme } from '@/theme/theme-context';

export type PlateStack = { plate: number; count: number };

/**
 * Plate colours per rack, the one place the app paints by denomination: the
 * colour IS the plate's identity on a real rack, so it is data, not theme.
 * Olympic kg plates (IWF), and the colour-coded lb bumpers, each the colour of
 * the kg plate it stands in for: a 55 lb plate is red like the 25 kg, a 45 blue
 * like the 20, a 35 yellow like the 15, a 25 green like the 10 and a 10 white
 * like the 5; the 5 and 2.5 lb change plates are neutral. metrifitness.com's rack
 * paints the same table. Anything off the standard falls back to neutral.
 */
const PLATE_COLORS: Record<Units, Record<number, string>> = {
  kg: {
    25: '#ef4444',
    20: '#3b82f6',
    15: '#eab308',
    10: '#22c55e',
    5: '#e5e7eb',
    2.5: '#f97316',
    1.25: '#a1a1aa',
  },
  lb: {
    55: '#ef4444',
    45: '#3b82f6',
    35: '#eab308',
    25: '#22c55e',
    10: '#e5e7eb',
    5: '#a1a1aa',
    2.5: '#a1a1aa',
  },
};
const NEUTRAL = '#a1a1aa';
/** The rack's tallest plate: anything heavier (a 55 lb) is drawn at its height. */
const TALLEST: Record<Units, number> = { kg: 25, lb: 45 };

const plateColor = (p: number, unit: Units) => PLATE_COLORS[unit][p] ?? NEUTRAL;
const plateHeight = (p: number, unit: Units) =>
  22 + (Math.min(p, TALLEST[unit]) / TALLEST[unit]) * 42;
/** Tallest plate (64) plus breathing room; the box never changes size. */
const GRAPHIC_HEIGHT = 96;

const Plate = ({ plate, unit }: { plate: number; unit: Units }) => (
  <View
    style={{
      height: plateHeight(plate, unit),
      width: 9,
      marginHorizontal: 1.5,
      borderRadius: 2,
      backgroundColor: plateColor(plate, unit),
    }}
  />
);

/**
 * A bar seen from the side: both sleeves loaded the same, largest plate
 * innermost. `mirror` draws the full bar (the session's weight sheet); off, it
 * draws one sleeve for the compact calculator card. No bar (a plate-loaded
 * machine) drops the shaft and keeps the sleeves.
 */
export const BarGraphic = ({
  plates,
  unit,
  bar = true,
  mirror = true,
}: {
  plates: PlateStack[];
  /** The rack the plates are counted in: it picks their colours. */
  unit: Units;
  bar?: boolean;
  mirror?: boolean;
}) => {
  const { muted } = useTheme();
  const loaded = plates.flatMap((p) => Array.from({ length: p.count }, () => p.plate));
  const inner = loaded.map((p, i) => <Plate key={`l${i}`} plate={p} unit={unit} />);
  const outer = [...loaded].reverse().map((p, i) => <Plate key={`r${i}`} plate={p} unit={unit} />);
  const sleeve = <View style={{ height: 6, width: 28, borderRadius: 2, backgroundColor: muted }} />;
  const collar = <View style={{ height: 10, width: 6, borderRadius: 2, backgroundColor: muted }} />;
  return (
    <View
      // A fixed box: adding plates must not move the controls under it.
      style={{ height: GRAPHIC_HEIGHT }}
      className="w-full flex-row items-center justify-center overflow-hidden rounded-card border border-ink-700 bg-ink-900/40 px-2"
    >
      {mirror ? (
        <>
          {sleeve}
          {outer}
          {collar}
        </>
      ) : null}
      <View
        style={{
          height: bar ? 6 : 2,
          width: mirror ? 72 : 36,
          borderRadius: 2,
          backgroundColor: muted,
          opacity: bar ? 1 : 0.35,
        }}
      />
      {collar}
      {inner}
      {sleeve}
    </View>
  );
};
