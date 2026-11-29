/**
 * The shapes a share card is made in, shared by the session card and the
 * progress card: each is laid out `CARD_WIDTH` dp wide and leaves the phone
 * `OUTPUT_WIDTH` px wide whatever its density (`useShareCard`'s `share(size)`).
 */

/** A card's layout width in dp: captured at 1080 px, so ×3 on the way out. */
export const CARD_WIDTH = 360;

/** Every card leaves this many pixels wide, never at the screen's density. */
const OUTPUT_WIDTH = 1080;

/** A story 9:16, a feed post 4:5, a square. */
export type ShareFormat = 'story' | 'post' | 'square';

/** Each format as height ÷ width. */
export const FORMAT_RATIO: Record<ShareFormat, number> = { story: 16 / 9, post: 5 / 4, square: 1 };

/** The pixel size a card of this shape (height ÷ width) is exported at. */
export const outputSize = (ratio: number): { width: number; height: number } => ({
  width: OUTPUT_WIDTH,
  height: Math.round(OUTPUT_WIDTH * ratio),
});
