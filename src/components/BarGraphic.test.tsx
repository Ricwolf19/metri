import { describe, expect, it } from '@jest/globals';
import { StyleSheet, type ViewStyle } from 'react-native';

import { BarGraphic } from '@/components/BarGraphic';
import { renderWithProviders } from '@/test/render';

type Node = { props: { style?: unknown }; children?: (Node | string)[] | null };

/** Every plate's style, innermost first: the plates are the 9 dp wide views. */
const plateStyles = (node: Node | null): ViewStyle[] => {
  if (!node || typeof node === 'string') return [];
  const style: ViewStyle = StyleSheet.flatten(node.props.style as ViewStyle) ?? {};
  const own = style.width === 9 ? [style] : [];
  return [...own, ...(node.children ?? []).flatMap((c) => plateStyles(c as Node))];
};

const drawStyles = async (unit: 'kg' | 'lb', plates: number[]) => {
  const { toJSON } = await renderWithProviders(
    <BarGraphic unit={unit} mirror={false} plates={plates.map((plate) => ({ plate, count: 1 }))} />,
  );
  return plateStyles(toJSON() as Node);
};

const draw = async (unit: 'kg' | 'lb', plates: number[]) =>
  (await drawStyles(unit, plates)).map((s) => String(s.backgroundColor));

describe('BarGraphic', () => {
  it('paints kg plates in the Olympic colours', async () => {
    expect(await draw('kg', [25, 20])).toEqual(['#ef4444', '#3b82f6']);
  });

  // The plate calculator loads a pound rack for an lb gym: its 25 was painted as a red
  // 25 kg plate beside a grey 45.
  it("paints a pound rack's plates in its own colours", async () => {
    expect(await draw('lb', [45, 25])).toEqual(['#3b82f6', '#22c55e']);
  });

  // The colour-coded lb bumpers: each the colour of the kg plate it stands in for (a 45 is
  // blue like the 20 kg), the 5 and 2.5 neutral change plates. Ranking them painted the 45 red.
  it('paints lb plates in the colours of the lb bumpers', async () => {
    expect(await draw('lb', [55, 45, 35, 25, 10, 5, 2.5])).toEqual([
      '#ef4444',
      '#3b82f6',
      '#eab308',
      '#22c55e',
      '#e5e7eb',
      '#a1a1aa',
      '#a1a1aa',
    ]);
  });

  it('gives each lb plate the colour of the kg plate it stands in for', async () => {
    expect(await draw('lb', [55, 45, 35, 25, 10])).toEqual(await draw('kg', [25, 20, 15, 10, 5]));
  });

  it('draws a 55 lb plate at the 45 lb height, the tallest', async () => {
    const [p55, p45, p35] = await drawStyles('lb', [55, 45, 35]);
    expect(p55.height).toBe(p45.height);
    expect(Number(p35.height)).toBeLessThan(Number(p45.height));
  });
});
