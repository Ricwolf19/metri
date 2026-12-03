import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { ShareCardModel } from '@/components/ui';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ShareCardPreview } from './ShareCardPreview';

// Jest has no SVG transformer (the mark's asset imports as a plain object): the mark draws nothing here.
jest.mock('@/components/ui/BrandMark', () => ({ BrandMark: () => null }));

const model: ShareCardModel = {
  look: 'summary',
  eyebrow: 'Workout complete',
  title: 'Upper A',
  subtitle: 'Week 3',
  footer: 'metrifitness.com · open source',
  hero: {
    kind: 'lift',
    label: 'Top exercise',
    name: 'Barbell Bench Press',
    value: '102.5 kg × 5',
    note: 'Heaviest ever',
  },
  metrics: [
    { label: 'Duration', value: '1h 05m' },
    { label: 'Volume', value: '5,400 kg' },
    { label: 'Sets', value: '18' },
    { label: 'Records', value: '1' },
  ],
};

type Host = { type: string; props: Record<string, unknown> };
const flat = (style: unknown) =>
  (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;
const views = () =>
  (screen.container.queryAll((n) => n.type === 'View') as unknown as Host[]).map((n) =>
    flat(n.props.style),
  );

describe('ShareCardPreview', () => {
  beforeEach(() => settings.setLocale('en'));

  it('is the live card, one button that opens the composer', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<ShareCardPreview model={model} format="story" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Card preview: Summary' });
    expect(button.props.accessibilityHint).toBe(
      'Opens the card to pick a style and a format, then share it.',
    );
    // The template itself, with the session's numbers on it.
    expect(screen.getByText('102.5 kg × 5')).toBeOnTheScreen();
    expect(screen.getByText('5,400 kg')).toBeOnTheScreen();
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('lays the card out at its own size and only draws it smaller', async () => {
    await renderWithProviders(
      <ShareCardPreview model={model} format="story" onPress={jest.fn()} />,
    );
    expect(views()).toContainEqual(expect.objectContaining({ width: 360, height: 640 }));
    // The frame around the card: laid out at the card's size, drawn scaled.
    const scaled = views().find((s) => s.width === 360 && Array.isArray(s.transform));
    const scale = (scaled?.transform as { scale: number }[])[0]?.scale;
    expect(scale).toBeGreaterThan(0);
    expect(scale).toBeLessThan(1);
  });
});
