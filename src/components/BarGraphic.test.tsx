import { describe, expect, it } from '@jest/globals';
import { StyleSheet, type ViewStyle } from 'react-native';

import { BarGraphic } from '@/components/BarGraphic';
import { renderWithProviders } from '@/test/render';

type Node = { props: { style?: unknown }; children?: (Node | string)[] | null };

/** Every plate's colour, innermost first: the plates are the 9 dp wide views. */
const plateColors = (node: Node | null): string[] => {
  if (!node || typeof node === 'string') return [];
  const style: ViewStyle = StyleSheet.flatten(node.props.style as ViewStyle) ?? {};
  const own = style.width === 9 ? [String(style.backgroundColor)] : [];
  return [...own, ...(node.children ?? []).flatMap((c) => plateColors(c as Node))];
};

const draw = async (unit: 'kg' | 'lb', plates: number[]) => {
  const { toJSON } = await renderWithProviders(
    <BarGraphic unit={unit} mirror={false} plates={plates.map((plate) => ({ plate, count: 1 }))} />,
  );
  return plateColors(toJSON() as Node);
};

describe('BarGraphic', () => {
  it('paints kg plates in the Olympic colours', async () => {
    expect(await draw('kg', [25, 20])).toEqual(['#ef4444', '#3b82f6']);
  });

  // The plate calculator loads a pound rack for an lb gym: its 25 was painted as a red
  // 25 kg plate beside a grey 45.
  it("paints a pound rack's plates in its own colours", async () => {
    expect(await draw('lb', [45, 25])).toEqual(['#ef4444', '#eab308']);
  });
});
