import type { SessionFormat } from './card-model';

type Type = { fontSize: number; lineHeight: number };
type Box = { paddingHorizontal: number; paddingVertical: number };

/**
 * The session card's room and type scale per format, in dp at `CARD_WIDTH`
 * (×3 on export). Sized against the worst case each holds — a long Spanish
 * reason on two lines in a story, every line single in a square — with room
 * to spare, and the body shrinks before the footer would ever move.
 */
type CardSizes = {
  /** A story viewer draws its bars over the top and the bottom: words stay clear of them. */
  frame: { padX: number; padTop: number; padBottom: number; gap: number; mark: number };
  wordmark: Type;
  eyebrow: Type;
  title: Type;
  subtitle: Type;
  heroLabel: Type;
  heroName: Type;
  heroValue: Type;
  heroNote: Type;
  /** The room above the hero's name, its number and its note. (Never a key named
   * `value`: the worklets plugin reads `x.value` in a style as a shared value.) */
  heroGaps: { name: number; number: number; note: number };
  /** A volume hero is the number alone: it takes the room the name and note leave. */
  volumeValue: Type;
  /** Between the hero and what follows it. */
  sectionGap: number;
  highlight: Box & { label: Type; title: Type; detail: Type; note: Type };
  tile: Box & { number: Type; label: Type; gap: number };
  record: Box & { name: Type; line: Type; gap: number; more: Type };
  footer: Type;
};

const type = (fontSize: number, lineHeight: number): Type => ({ fontSize, lineHeight });

export const CARD_SIZES: Record<SessionFormat, CardSizes> = {
  story: {
    frame: { padX: 28, padTop: 64, padBottom: 60, gap: 16, mark: 30 },
    wordmark: type(17, 22),
    eyebrow: type(11, 14),
    title: type(30, 36),
    subtitle: type(14, 20),
    heroLabel: type(11, 14),
    heroName: type(20, 26),
    heroValue: type(52, 58),
    heroNote: type(14, 20),
    heroGaps: { name: 8, number: 2, note: 6 },
    volumeValue: type(64, 72),
    sectionGap: 20,
    highlight: {
      paddingHorizontal: 14,
      paddingVertical: 12,
      label: type(10, 13),
      title: type(16, 21),
      detail: type(14, 19),
      note: type(12, 16),
    },
    tile: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      number: type(24, 30),
      label: type(10, 13),
      gap: 8,
    },
    record: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      name: type(17, 22),
      line: type(14, 19),
      gap: 8,
      more: type(13, 18),
    },
    footer: type(12, 16),
  },
  square: {
    frame: { padX: 22, padTop: 22, padBottom: 20, gap: 12, mark: 22 },
    wordmark: type(14, 18),
    eyebrow: type(9, 12),
    title: type(20, 26),
    subtitle: type(12, 16),
    heroLabel: type(10, 13),
    heroName: type(15, 20),
    heroValue: type(36, 42),
    heroNote: type(12, 16),
    heroGaps: { name: 5, number: 1, note: 3 },
    volumeValue: type(44, 50),
    sectionGap: 12,
    highlight: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      label: type(9, 12),
      title: type(14, 18),
      detail: type(12, 16),
      note: type(11, 14),
    },
    tile: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      number: type(17, 21),
      label: type(9, 12),
      gap: 6,
    },
    record: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      name: type(14, 19),
      line: type(12, 16),
      gap: 6,
      more: type(11, 15),
    },
    footer: type(11, 14),
  },
};

/**
 * The panel cards' room and type (the calculator, a day and a week of food, a
 * trend, the week's muscles), in dp at `CARD_WIDTH`, inside the session card's
 * frame (`CARD_SIZES[format].frame`, its head and footer). A story leaves the
 * body about 360 dp and a square about 220: each model trims its lists to what
 * its format holds (`PANEL_FIT`), so nothing reaches the clip.
 */
type PanelSizes = {
  hero: {
    label: Type;
    value: Type;
    unit: Type;
    note: Type;
    gaps: { number: number; note: number };
  };
  /** Between the hero and each block under it. */
  sectionGap: number;
  /** A block's small lime name ("Meals"). */
  blockLabel: Type & { gap: number };
  /** The progress track under a hero or a gauge. */
  bar: { height: number; gap: number };
  /** A gauge tile: its name, its number, what it is read against, its bar. */
  gauge: Box & { label: Type; number: Type; target: Type; gap: number };
  /** The calculator's inputs, three to a row, with no tile behind them. */
  input: { label: Type; number: Type; gap: number };
  /** A list line: a meal and its calories, a muscle and its sets. */
  line: Type & { gap: number; bar: number };
  /** The trend's line and the week's bars, with the axis under them. */
  chart: { height: number; axis: Type; stroke: number; dot: number };
};

export const PANEL_SIZES: Record<SessionFormat, PanelSizes> = {
  story: {
    hero: {
      label: type(11, 14),
      value: type(44, 50),
      unit: type(18, 24),
      note: type(13, 18),
      gaps: { number: 2, note: 5 },
    },
    sectionGap: 18,
    blockLabel: { ...type(10, 13), gap: 8 },
    bar: { height: 6, gap: 10 },
    gauge: {
      paddingHorizontal: 8,
      paddingVertical: 8,
      label: type(9, 12),
      number: type(18, 22),
      target: type(11, 14),
      gap: 6,
    },
    input: { label: type(9, 12), number: type(15, 20), gap: 8 },
    line: { ...type(14, 18), gap: 3, bar: 5 },
    chart: { height: 130, axis: type(10, 13), stroke: 3, dot: 5 },
  },
  square: {
    hero: {
      label: type(10, 13),
      value: type(30, 36),
      unit: type(14, 18),
      note: type(11, 14),
      gaps: { number: 1, note: 3 },
    },
    sectionGap: 10,
    blockLabel: { ...type(9, 12), gap: 4 },
    bar: { height: 4, gap: 6 },
    gauge: {
      paddingHorizontal: 7,
      paddingVertical: 6,
      label: type(8, 11),
      number: type(16, 19),
      target: type(10, 12),
      gap: 5,
    },
    input: { label: type(8, 11), number: type(13, 16), gap: 6 },
    line: { ...type(11, 14), gap: 2, bar: 4 },
    chart: { height: 56, axis: type(9, 12), stroke: 2, dot: 4 },
  },
};

/**
 * How much of a list each format holds before the model trims it (and says
 * "+n more" where it counts): measured against `PANEL_SIZES`.
 */
export const PANEL_FIT: Record<
  SessionFormat,
  { inputs: number; rows: number; meals: number; muscles: number; points: number }
> = {
  story: { inputs: 9, rows: 3, meals: 5, muscles: 14, points: 16 },
  square: { inputs: 6, rows: 3, meals: 6, muscles: 10, points: 12 },
};
