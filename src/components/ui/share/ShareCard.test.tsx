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
  footer: 'metrifitness.com · open source',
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

const footer = 'metrifitness.com · open source';

const calc: ShareCardModel = {
  look: 'calc',
  eyebrow: 'My result',
  title: '1RM Calculator',
  footer: 'metrifitness.com/tools/1rm-calculator',
  hero: { label: 'Estimated 1RM', value: '116.7', unit: 'kg', note: 'Epley, from 5 reps' },
  inputsLabel: 'Inputs',
  inputs: [
    { label: 'Weight', value: '100 kg' },
    { label: 'Reps', value: '5' },
    { label: 'Formula', value: 'Epley' },
    { label: 'Sex', value: 'Male' },
  ],
  rows: [
    { label: '95% · 2', value: '110.9 kg' },
    { label: '90% · 4', value: '105 kg' },
  ],
};

const gauge = (label: string, value: string, target?: string) => ({
  label,
  value,
  target,
  share: 0.5,
  color: '#38bdf8',
});

const day: ShareCardModel = {
  look: 'day',
  eyebrow: 'What I ate today',
  title: 'Thursday · 3 Dec',
  footer,
  hero: { label: 'Calories', value: '1,840', unit: 'kcal', note: 'of 2,200 kcal · 360 kcal left' },
  energy: 0.84,
  gauges: [
    gauge('Protein', '142 g', 'of 160 g'),
    gauge('Carbs', '190 g', 'of 250 g'),
    gauge('Fat', '62 g', 'of 70 g'),
    gauge('Water', '2.25 L', 'of 3 L'),
  ],
  mealsLabel: 'Meals',
  meals: [gauge('Breakfast', '420 kcal', '23%'), gauge('Lunch', '820 kcal', '45%')],
};

const week: ShareCardModel = {
  look: 'foodWeek',
  eyebrow: 'My week of eating',
  title: 'Week of 30 Nov',
  subtitle: '3 of 7 days logged',
  footer,
  hero: { label: 'Daily average', value: '2,133', unit: 'kcal', note: 'Goal: 2,200 kcal a day' },
  days: ['M 30', 'T 1', 'W 2', 'T 3', 'F 4', 'S 5', 'S 6'].map((label, i) => ({
    label,
    share: i < 4 && i !== 2 ? 0.8 : null,
  })),
  goal: 0.85,
  gauges: [gauge('Protein', '107 g'), gauge('Carbs', '267 g'), gauge('Fat', '53 g')],
};

const trend: ShareCardModel = {
  look: 'trend',
  eyebrow: 'Estimated max',
  title: 'Bench Press',
  footer,
  hero: { label: 'Latest e1RM', value: '107.5', unit: 'kg', note: '+7.5 kg since 1 Oct' },
  points: [0.1, 0.4, null, 0.9],
  axis: { from: '1 Oct', to: '12 Oct' },
  metrics: [
    { label: 'Best', value: '107.5 kg' },
    { label: 'Change', value: '+8%' },
    { label: 'Sessions', value: '3' },
  ],
};

const muscles: ShareCardModel = {
  look: 'muscles',
  eyebrow: 'My training week',
  title: 'Sets per muscle',
  subtitle: 'Week of 30 Nov',
  footer,
  hero: { label: 'Muscles in range', value: '1', unit: 'of 3 trained' },
  rows: [gauge('Quads', '22.5'), gauge('Chest', '12'), gauge('Triceps', '6')],
  band: { start: 1 / 3, end: 2 / 3 },
  more: '+2 more',
};

describe('the panel cards', () => {
  const panels = [calc, day, week, trend, muscles];

  it("draws a calculator's result, the inputs it read and its rows, and the web page", async () => {
    await show(calc);
    for (const words of ['My result', '1RM Calculator', 'Estimated 1RM', '116.7', 'kg']) {
      expect(screen.getByText(words)).toBeOnTheScreen();
    }
    for (const words of ['Inputs', 'Weight', '100 kg', 'Formula', 'Epley', '110.9 kg']) {
      expect(screen.getByText(words)).toBeOnTheScreen();
    }
    expect(screen.getByText('metrifitness.com/tools/1rm-calculator')).toBeOnTheScreen();
  });

  it('draws a day of food: the calories, the macros and water, the meals', async () => {
    for (const format of ['story', 'square'] as const) {
      await show(day, format);
      for (const words of ['What I ate today', '1,840', 'of 2,200 kcal · 360 kcal left']) {
        expect(screen.getByText(words)).toBeOnTheScreen();
      }
      for (const words of ['Protein', '142 g', 'of 160 g', 'Water', '2.25 L', 'Meals', 'Lunch']) {
        expect(screen.getByText(words)).toBeOnTheScreen();
      }
      expect(screen.getByText('820 kcal')).toBeOnTheScreen();
    }
  });

  it('draws a week of food with a label under every day', async () => {
    await show(week, 'square');
    expect(screen.getByText('Week of 30 Nov')).toBeOnTheScreen();
    expect(screen.getByText('3 of 7 days logged')).toBeOnTheScreen();
    for (const label of ['M 30', 'W 2', 'S 6']) expect(screen.getByText(label)).toBeOnTheScreen();
    expect(screen.getByText('Goal: 2,200 kcal a day')).toBeOnTheScreen();
  });

  it('draws a trend with its dates under the line and its tiles', async () => {
    await show(trend);
    for (const words of ['Bench Press', '107.5', '+7.5 kg since 1 Oct', '1 Oct', '12 Oct']) {
      expect(screen.getByText(words)).toBeOnTheScreen();
    }
    expect(screen.getByText('+8%')).toBeOnTheScreen();
  });

  it('draws the sets per muscle and counts the rest', async () => {
    await show(muscles, 'square');
    for (const words of ['Sets per muscle', 'Quads', '22.5', 'Triceps', '+2 more']) {
      expect(screen.getByText(words)).toBeOnTheScreen();
    }
  });

  it('keeps every panel card in its format, on the dark frame, its text never scaled', async () => {
    for (const model of panels) {
      for (const [format, height] of [
        ['story', 640],
        ['square', 360],
      ] as const) {
        await show(model, format);
        expect(root()).toMatchObject({ width: 360, height });
        expect(root().backgroundColor).toEqual(expect.any(String));
        const texts = screen.getAllByText(/./);
        expect(texts.filter((node) => node.props.allowFontScaling !== false)).toEqual([]);
      }
    }
  });
});
