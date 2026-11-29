import { createContext, useContext } from 'react';

import { surfaceFill, tintedFill, type Fill, type Surface, type Tint } from './edge-fade';

/** Nothing declared means the screen itself: every screen and sheet is ink-900. */
const SurfaceContext = createContext<Fill>(surfaceFill('base'));

/** The opaque colour under this point of the tree, as the nearest painter declared it. */
export const useFill = (): Fill => useContext(SurfaceContext);

type Props = { children: React.ReactNode } & (
  { surface: Surface; tint?: Tint } | { surface?: undefined; tint: Tint }
);

/**
 * Declares the fill its children sit on. `Card` and `Sheet` wrap their own
 * content in it; a one-off box that paints a fill of its own (an inset
 * `bg-ink-850` row, a `bg-ink-800` panel) wraps its content too, so the edge
 * fades of the strips inside melt into that box rather than the screen. A box
 * whose fill is TRANSLUCENT (`bg-red-500/10`) passes it as `tint`: laid over
 * `surface`, or over whatever was declared above, it is the one opaque colour
 * those strips must fade into.
 */
export const OnSurface = ({ surface, tint, children }: Props) => {
  const above = useContext(SurfaceContext);
  const under = surface ? surfaceFill(surface) : above;
  return <SurfaceContext value={tint ? tintedFill(under, tint) : under}>{children}</SurfaceContext>;
};
