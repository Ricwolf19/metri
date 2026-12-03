/**
 * The trend card's line, worked out as plain numbers so it is tested without
 * a view: each point's place in the plot, the line's paths (broken at a gap,
 * never drawn across an unknown week) and the area under them.
 */

type Point = { x: number; y: number };

export type TrendGeometry = {
  /** One stroke per run of known points. */
  lines: string[];
  /** The fill under each run of two or more points. */
  areas: string[];
  /** Every known point, oldest first; the last is the one the hero reads. */
  dots: Point[];
};

const fixed = (n: number): string => String(Math.round(n * 10) / 10);

/**
 * `points` are oldest first, 0–1 between the series' lowest and highest (null:
 * a gap), drawn in a `width` × `height` box with `inset` kept clear on every
 * side so the dots are never cut. One point sits in the middle.
 */
export const trendGeometry = (
  points: readonly (number | null)[],
  width: number,
  height: number,
  inset: number,
): TrendGeometry => {
  const n = points.length;
  const span = Math.max(0, width - 2 * inset);
  const rise = Math.max(0, height - 2 * inset);
  const at = (i: number, v: number): Point => ({
    x: n > 1 ? inset + (i * span) / (n - 1) : width / 2,
    y: inset + (1 - Math.max(0, Math.min(1, v))) * rise,
  });

  const runs: Point[][] = [];
  let run: Point[] = [];
  points.forEach((v, i) => {
    if (v == null) {
      if (run.length) runs.push(run);
      run = [];
      return;
    }
    run.push(at(i, v));
  });
  if (run.length) runs.push(run);

  const path = (pts: Point[]) =>
    pts.map((p, i) => `${i ? 'L' : 'M'}${fixed(p.x)} ${fixed(p.y)}`).join(' ');
  const bottom = fixed(height);
  return {
    lines: runs.filter((r) => r.length > 1).map(path),
    areas: runs
      .filter((r) => r.length > 1)
      .map(
        (r) => `${path(r)} L${fixed(r[r.length - 1].x)} ${bottom} L${fixed(r[0].x)} ${bottom} Z`,
      ),
    dots: runs.flat(),
  };
};

/**
 * Values as the line reads them: 0–1 between their own lowest and highest, a
 * flat series in the middle. A tenth of the range is left above and below, so
 * the line never runs along the plot's edge.
 */
export const normalizeSeries = (values: readonly (number | null)[]): (number | null)[] => {
  const known = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (!known.length) return values.map(() => null);
  const lo = Math.min(...known);
  const hi = Math.max(...known);
  if (hi - lo < 1e-9) return values.map((v) => (v == null ? null : 0.5));
  const pad = (hi - lo) * 0.1;
  return values.map((v) => (v == null ? null : (v - lo + pad) / (hi - lo + 2 * pad)));
};
