import type { ViewStyle } from 'react-native';

import { THEME_VARS } from '@/theme/tokens';

/**
 * The fill a piece of UI sits on, named the way `Card` names its own: `base`
 * is the screen and every sheet (ink-900), `raised` a card (ink-800), `sunken`
 * the inset box inside one (ink-850). Whatever paints the fill declares it
 * (`surface.tsx`), so an edge fade melts into the colour actually behind it.
 */
export type Surface = 'base' | 'raised' | 'sunken';

/** The theme token each surface paints: the classes Screen/Sheet and Card use. */
const SURFACE_TOKEN: Record<Surface, string> = {
  base: '--ink-900',
  raised: '--ink-800',
  sunken: '--ink-850',
};

/**
 * A translucent fill a box paints over whatever is under it, as its class names
 * it: `bg-red-500/10` is `{ token: '--red-500', alpha: 0.1 }`. The box declares
 * it beside the class (`<OnSurface tint>`), and the strips inside fade into the
 * one opaque colour the two make together — faded into the card instead, a
 * skipped row's red ended in a dark band.
 */
export type Tint = { token: string; alpha: number };

/**
 * An opaque colour as `r g b` channels, the shape the theme tokens hold: what a
 * fade must end in. A string, so a fill computed again on every render is
 * still the same value to whatever reads it.
 */
export type Fill = string;

const channelsOf = (fill: Fill): number[] => fill.split(' ').map(Number);

/** The colour a surface paints. */
export const surfaceFill = (surface: Surface): Fill => THEME_VARS[SURFACE_TOKEN[surface]];

/**
 * `tint` laid over `under` the way the screen composites it, channel by channel:
 * red-500 at 10 % over a card is one opaque reddish ink, never raw hex.
 */
export const tintedFill = (under: Fill, { token, alpha }: Tint): Fill => {
  const top = channelsOf(THEME_VARS[token] ?? '0 0 0');
  return channelsOf(under)
    .map((c, i) => Math.round(top[i] * alpha + c * (1 - alpha)))
    .join(' ');
};

/** `rgba(r,g,b,a)` for a fill: the colour stops take a string. */
export const fillRgba = (fill: Fill, alpha: number): string =>
  `rgba(${channelsOf(fill).join(',')},${alpha})`;

export type FadeEdge = 'left' | 'right' | 'top' | 'bottom';

/**
 * How far the fade reaches in from its edge. A row's reads past the 17.5–20 dp
 * gutter a bleeding strip runs through (`gutter.ts`) and still never hides a
 * short chip outright; an area's covers the glyphs a 44 dp row cuts at the
 * clip, and over a sheet's bottom safe area it reaches past a gesture bar.
 */
export const FADE_SIZE = { row: 32, area: 36 } as const;

/**
 * Which ends of a scroller still hide content, from the frame, the content and
 * the offset along its axis. `slack` is how much unreached scroll is ignored:
 * a few pixels are not worth fading the first or last item.
 */
export const hiddenEnds = (
  frame: number,
  content: number,
  offset: number,
  slack: number,
): { start: boolean; end: boolean } => {
  const overflowing = frame > 0 && content > frame + 1;
  return {
    start: overflowing && offset > slack,
    end: overflowing && content - frame - offset > slack,
  };
};

/** The gradient runs from the edge inwards: opaque surface, then clear. */
const TOWARDS: Record<FadeEdge, string> = {
  left: 'to right',
  right: 'to left',
  top: 'to bottom',
  bottom: 'to top',
};

/**
 * The fade's opacity a share `t` of its depth in from the edge: one minus a
 * smoothstep, flat at both ends. Near-opaque against the edge (above 0.9
 * through the first 15 %), which hides the scroller's cut where nothing bleeds
 * past it — opaque only at the very edge, a word clipped there still read at
 * 40–90 % and the clip showed as a hard line through it. Then it eases out and
 * lands on clear with no line where it stops. The solid band it replaces ended
 * in a kink the eye read as a second edge.
 */
const ease = (t: number): number => 1 - t * t * (3 - 2 * t);

/** Eighths: enough stops that the straight runs between them read as the curve. */
const STOP_COUNT = 9;

const STOPS = Array.from({ length: STOP_COUNT }, (_, i) => {
  const t = i / (STOP_COUNT - 1);
  return { alpha: Math.round(ease(t) * 1000) / 1000, at: `${t * 100}%` };
});

/**
 * The eased ramp in ONE colour, from `alpha` where it starts to clear where it
 * ends: an edge fade (opaque surface into the scroller) and the hold button's
 * soft leading edge (its fill's own tint into nothing) are the same curve.
 * One colour throughout, only its alpha moving: no grey band in the middle
 * whichever space the platform interpolates in.
 */
export const easedRamp = (
  fill: Fill,
  alpha: number,
  direction: string,
): NonNullable<ViewStyle['experimental_backgroundImage']> => [
  {
    type: 'linear-gradient',
    direction,
    colorStops: STOPS.map((s) => ({
      color: fillRgba(fill, Math.round(alpha * s.alpha * 1000) / 1000),
      positions: [s.at],
    })),
  },
];

const PLACE: Record<FadeEdge, ViewStyle> = {
  left: { top: 0, bottom: 0, left: 0, width: FADE_SIZE.row },
  right: { top: 0, bottom: 0, right: 0, width: FADE_SIZE.row },
  top: { left: 0, right: 0, top: 0, height: FADE_SIZE.area },
  bottom: { left: 0, right: 0, bottom: 0, height: FADE_SIZE.area },
};

const build = (fill: Fill, edge: FadeEdge): ViewStyle => ({
  position: 'absolute',
  ...PLACE[edge],
  experimental_backgroundImage: easedRamp(fill, 1, TOWARDS[edge]),
});

/**
 * Built once per (fill, edge) and kept: the style object holds its identity
 * across renders, so a row that re-renders on every scroll event never re-sends
 * the gradient to the native side.
 */
const STYLES = new Map<string, ViewStyle>();

/** The absolute, gradient-filled style of a fade on `edge` over `fill`. */
export const fadeStyle = (fill: Fill, edge: FadeEdge): ViewStyle => {
  const key = `${fill}:${edge}`;
  const seen = STYLES.get(key);
  if (seen) return seen;
  const style = build(fill, edge);
  STYLES.set(key, style);
  return style;
};
