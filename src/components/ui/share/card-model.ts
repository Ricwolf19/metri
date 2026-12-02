import { FORMAT_RATIO, type ShareFormat } from './formats';

/**
 * What the session card can say, as plain data: `sessionShareModel`
 * (`features/share/models.ts`) fills it and `ShareCard` draws it, so the copy
 * is tested without a view. @see src/features/share/AGENTS.md "Share cards".
 */

/** The session card's styles: the session, its records, or a sticker for a photo. */
export type ShareLook = 'summary' | 'records' | 'sticker';

/** The session card's formats. The sticker ignores them: it keeps its own shape. */
export type SessionFormat = Extract<ShareFormat, 'story' | 'square'>;

export type ShareMetric = { label: string; value: string };

type CardHead = {
  /** Small lime uppercase line above the title ("Workout complete"). */
  eyebrow: string;
  /** The split's name. */
  title: string;
  /** "Week 3"; absent outside a program. */
  subtitle?: string;
  footer: string;
};

/**
 * The number the card leads with: the top exercise's top set (`lift`, with its
 * name and the reason it is the top one), or the session's volume.
 */
type ShareHero =
  | { kind: 'lift'; label: string; name: string; value: string; note: string }
  | { kind: 'volume'; label: string; value: string };

export type SummaryCardModel = CardHead & {
  look: 'summary';
  hero: ShareHero;
  /** The top exercise, set apart, when the hero is the volume. */
  highlight?: { label: string; title: string; detail: string; note: string };
  /** Four stats two by two; three to a row beside a volume hero, which is the fourth. */
  metrics: ShareMetric[];
};

export type RecordsCardModel = CardHead & {
  look: 'records';
  /** As many as the format holds: the exercise, the record set, why it is one. */
  records: { name: string; set: string; reason: string }[];
  /** "+2 more" when the session set more records than the format holds. */
  more?: string;
};

export type StickerCardModel = {
  look: 'sticker';
  title: string;
  subtitle?: string;
  metrics: ShareMetric[];
};

export type ShareCardModel = SummaryCardModel | RecordsCardModel | StickerCardModel;

/** The sticker's own shape (height ÷ width): a block laid over a photo, never a frame. */
export const STICKER_RATIO = 3 / 4;

/** A card's shape, height ÷ width. */
export const cardRatio = (look: ShareLook, format: SessionFormat): number =>
  look === 'sticker' ? STICKER_RATIO : FORMAT_RATIO[format];

/** Rows of stats: up to three share a row, four go two by two (never four to a row). */
export const tileRows = (metrics: readonly ShareMetric[]): ShareMetric[][] => {
  const perRow = metrics.length > 3 ? 2 : Math.max(1, metrics.length);
  const rows: ShareMetric[][] = [];
  for (let i = 0; i < metrics.length; i += perRow) rows.push(metrics.slice(i, i + perRow));
  return rows;
};
