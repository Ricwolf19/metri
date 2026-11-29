// The pure modules, not the barrel: this is read under vitest, with no React Native.
import { cardRatio, type SessionFormat, type ShareLook } from '@/components/ui/share/card-model';
import { outputSize } from '@/components/ui/share/formats';
import { FIT_CAP } from '@/components/ui/sheet-math';

/**
 * The share composer's arithmetic, kept pure so it is tested without a view:
 * how tall its card preview may be, which page a swipe came to rest on, and
 * the pixel size a card leaves at.
 */

/**
 * Everything in the composer but the preview — the handle, the title, the
 * two pickers with the hint, the Share bar and its two-line note, and the
 * bottom inset of a three-button navigation bar — about 420 dp, with room to
 * spare. Past it the body scrolls; the Share bar never does.
 */
const COMPOSER_CHROME = 440;
/** A short phone's floor: smaller, the card no longer reads; the body scrolls instead. */
const PREVIEW_MIN = 200;
/** A tall phone's ceiling: taller, the pickers and Share drift out of the thumb's reach. */
const PREVIEW_MAX = 440;

/**
 * The preview's height: what the sheet's ceiling leaves once the controls
 * have their room, so the whole composer opens without a scroll on a phone.
 */
export const composerPreviewHeight = (windowHeight: number): number =>
  Math.round(
    Math.min(PREVIEW_MAX, Math.max(PREVIEW_MIN, windowHeight * FIT_CAP - COMPOSER_CHROME)),
  );

/** The page a paging scroller settled on, from its offset. */
export const settledPage = (offsetX: number, pageWidth: number, pages: number): number =>
  pageWidth > 0 ? Math.min(pages - 1, Math.max(0, Math.round(offsetX / pageWidth))) : 0;

/**
 * The PNG's size: 1080 px wide whatever the phone's density (as the progress
 * card leaves), as tall as the style and format make it — a 9:16 story
 * 1080 × 1920, a square 1080 × 1080, the sticker its own shape.
 */
export const exportSize = (look: ShareLook, format: SessionFormat) =>
  outputSize(cardRatio(look, format));
