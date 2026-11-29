import { describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { renderWithProviders } from '@/test/render';

import type { SessionFormat, ShareCardModel } from './card-model';
import { ShareCard } from './ShareCard';

// Jest has no SVG transformer (the mark's asset imports as a plain object): the mark draws nothing here.
jest.mock('@/components/ui/BrandMark', () => ({ BrandMark: () => null }));

const head = {
  eyebrow: 'Workout complete',
  title: 'Upper A',
  subtitle: 'Week 3',
  footer: 'metri.info · open source',
};

const stats = [
  { label: 'Duration', value: '1h 05m' },
  { label: 'Volume', value: '5,400 kg' },
  { label: 'Sets', value: '18' },
  { label: 'Records', value: '2' },
];

const summary: ShareCardModel = {
  look: 'summary',
  ...head,
  hero: {
    kind: 'lift',
    label: 'Top exercise',
    name: 'Barbell Bench Press',
    value: '102.5 kg × 5',
    note: 'Estimated max +4.2 % vs your last 8 weeks',
  },
  metrics: stats,
};

const records: ShareCardModel = {
  look: 'records',
  ...head,
  eyebrow: 'New records',
  records: [
    { name: 'Barbell Bench Press', set: '102.5 kg × 5', reason: 'Heaviest ever' },
    { name: 'Curl', set: '40 kg × 13', reason: 'Most reps at 40 kg' },
  ],
  more: '+2 more',
};

const sticker: ShareCardModel = {
  look: 'sticker',
  title: 'Upper A',
  subtitle: 'Week 3',
  metrics: stats,
};

const show = (model: ShareCardModel, format: SessionFormat = 'story') =>
  renderWithProviders(<ShareCard model={model} format={format} />);

type Host = {
  type: string;
  props: Record<string, unknown>;
  queryAll: (match: (node: Host) => boolean) => Host[];
};

const flat = (style: unknown) =>
  (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;

const hosts = (match: (node: Host) => boolean): Host[] =>
  screen.container.queryAll((n) => match(n as unknown as Host)) as unknown as Host[];

/** The card's own view: the one laid out at the card's width. */
const card = () => hosts((n) => n.type === 'View' && flat(n.props.style).width === 360)[0];
const root = () => flat(card()?.props.style);

describe('ShareCard', () => {
  it('leads the summary with the top lift, its name and why, then the four stats', async () => {
    await show(summary);
    expect(screen.getByText('★ Top exercise')).toBeOnTheScreen();
    expect(screen.getByText('Barbell Bench Press')).toBeOnTheScreen();
    expect(screen.getByText('102.5 kg × 5')).toBeOnTheScreen();
    expect(screen.getByText('Estimated max +4.2 % vs your last 8 weeks')).toBeOnTheScreen();
    for (const value of ['1h 05m', '5,400 kg', '18', '2']) {
      expect(screen.getByText(value)).toBeOnTheScreen();
    }
  });

  it('sets the top exercise apart under a volume hero', async () => {
    await show({
      ...summary,
      hero: { kind: 'volume', label: 'Volume', value: '5,400 kg' },
      highlight: {
        label: 'Top exercise',
        title: 'Pull-up',
        detail: '0 kg × 12',
        note: 'Most reps at body weight',
      },
      metrics: stats.filter((m) => m.label !== 'Volume'),
    });
    expect(screen.getByText('5,400 kg')).toBeOnTheScreen();
    expect(screen.getByText('★ Top exercise')).toBeOnTheScreen();
    expect(screen.getByText('Pull-up')).toBeOnTheScreen();
    expect(screen.getByText('0 kg × 12')).toBeOnTheScreen();
  });

  it('lists every record with its set and its reason, and counts the rest', async () => {
    await show(records, 'square');
    expect(screen.getByText('New records')).toBeOnTheScreen();
    expect(screen.getByText('Curl')).toBeOnTheScreen();
    expect(screen.getByText('40 kg × 13')).toBeOnTheScreen();
    expect(screen.getByText(/Most reps at 40 kg/)).toBeOnTheScreen();
    expect(screen.getByText('+2 more')).toBeOnTheScreen();
  });

  it('is a story 9:16 or a square, and the sticker keeps its own shape', async () => {
    await show(summary, 'story');
    expect(root()).toMatchObject({ width: 360, height: 640 });
    await show(records, 'square');
    expect(root()).toMatchObject({ width: 360, height: 360 });
    await show(sticker, 'square');
    expect(root()).toMatchObject({ width: 360, height: 270 });
  });

  // The PNG keeps its alpha: the lifter lays the sticker over their own photo.
  it('paints nothing behind the sticker, and lifts every word off the photo with a shadow', async () => {
    await show(sticker);
    expect(root().backgroundColor).toBeUndefined();
    // Not the card's own view alone: a fill anywhere inside it lands in the PNG too.
    const inside = card()?.queryAll((n) => n.type === 'View') ?? [];
    expect(inside.length).toBeGreaterThan(3);
    for (const view of inside) {
      expect(flat(view.props.style).backgroundColor).toBeUndefined();
      expect(String(view.props.className ?? '')).not.toMatch(/\bbg-/);
    }
    const texts = hosts((n) => n.type === 'Text');
    expect(texts.length).toBeGreaterThan(8);
    for (const text of texts) expect(flat(text.props.style)).toHaveProperty('textShadowColor');
    await show(summary);
    expect(root().backgroundColor).toEqual(expect.any(String));
  });

  it('never scales its text with the phone: it is a fixed-size image', async () => {
    for (const [model, format] of [
      [summary, 'story'],
      [summary, 'square'],
      [records, 'story'],
      [sticker, 'story'],
    ] as const) {
      await show(model, format);
      const texts = screen.getAllByText(/./);
      expect(texts.length).toBeGreaterThan(5);
      expect(texts.filter((node) => node.props.allowFontScaling !== false)).toEqual([]);
    }
  });
});
