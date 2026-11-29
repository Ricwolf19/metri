/// <reference types="node" />
import { createRequire } from 'node:module';

import resolveConfig from 'tailwindcss/resolveConfig';
import { describe, expect, it } from 'vitest';

import { THEME_VARS, tokenRgba } from '@/theme/tokens';

import {
  FADE_SIZE,
  easedRamp,
  fadeStyle,
  fillRgba,
  hiddenEnds,
  surfaceFill,
  tintedFill,
} from './edge-fade';
import { SHEET_GUTTER } from './gutter';

describe('hiddenEnds', () => {
  it('fades nothing before both sizes are measured', () => {
    expect(hiddenEnds(0, 400, 0, 12)).toEqual({ start: false, end: false });
    expect(hiddenEnds(300, 0, 0, 12)).toEqual({ start: false, end: false });
  });

  it('fades nothing when the content fits', () => {
    expect(hiddenEnds(300, 300, 0, 12)).toEqual({ start: false, end: false });
    expect(hiddenEnds(300, 300.5, 0, 12)).toEqual({ start: false, end: false });
  });

  it('fades the far end at the start, both in the middle, the near end at the end', () => {
    expect(hiddenEnds(300, 600, 0, 12)).toEqual({ start: false, end: true });
    expect(hiddenEnds(300, 600, 150, 12)).toEqual({ start: true, end: true });
    expect(hiddenEnds(300, 600, 300, 12)).toEqual({ start: true, end: false });
  });

  it('ignores unreached scroll within the slack', () => {
    expect(hiddenEnds(300, 600, 12, 12).start).toBe(false);
    expect(hiddenEnds(300, 600, 13, 12).start).toBe(true);
    expect(hiddenEnds(300, 600, 288, 12).end).toBe(false);
    expect(hiddenEnds(300, 600, 287, 12).end).toBe(true);
  });
});

type Gradient = {
  type: string;
  direction: string;
  colorStops: { color: string; positions: string[] }[];
};

const gradientOf = (style: ReturnType<typeof fadeStyle>): Gradient =>
  (style.experimental_backgroundImage as Gradient[])[0];

/** The gradient as (share of the depth, opacity) points, edge first. */
const curveOf = (style: ReturnType<typeof fadeStyle>): { at: number; alpha: number }[] =>
  gradientOf(style).colorStops.map((s) => ({
    at: parseFloat(s.positions[0]) / 100,
    alpha: Number(/,([\d.]+)\)$/.exec(s.color)?.[1]),
  }));

/** The opacity drawn at `t`: the platform runs a straight line between stops. */
const alphaAt = (curve: { at: number; alpha: number }[], t: number): number => {
  const next = curve.findIndex((p) => p.at >= t);
  const a = curve[next - 1];
  const b = curve[next];
  return a.alpha + ((b.alpha - a.alpha) * (t - a.at)) / (b.at - a.at);
};

describe('fadeStyle', () => {
  it('melts into the declared surface, opaque at the edge and clear inwards', () => {
    const g = gradientOf(fadeStyle(surfaceFill('raised'), 'right'));
    expect(g.type).toBe('linear-gradient');
    expect(g.direction).toBe('to left');
    expect(g.colorStops[0].color).toBe(tokenRgba('--ink-800', 1));
    expect(g.colorStops.at(-1)?.color).toBe(tokenRgba('--ink-800', 0));
  });

  it('stays near-opaque through the first 15 %, so a cut at the clip never shows', () => {
    // Opaque at 0 % only, a row cut at the edge still read through and its
    // clip drew a hard line across the text.
    const curve = curveOf(fadeStyle(surfaceFill('base'), 'bottom'));
    expect(curve[0]).toEqual({ at: 0, alpha: 1 });
    expect(alphaAt(curve, 0.15)).toBeGreaterThan(0.9);
    expect(curve.at(-1)).toEqual({ at: 1, alpha: 0 });
  });

  it('only ever thins, easing out with no kink a second edge could read in', () => {
    // The solid band it replaced held 1 to 35 % and then dropped: the eye read
    // that corner as an edge of its own.
    const curve = curveOf(fadeStyle(surfaceFill('raised'), 'left'));
    expect(curve.length).toBeGreaterThanOrEqual(6);
    const slopes = curve.slice(1).map((p, i) => (curve[i].alpha - p.alpha) / (p.at - curve[i].at));
    for (const slope of slopes) expect(slope).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < slopes.length; i++) {
      expect(Math.abs(slopes[i] - slopes[i - 1])).toBeLessThan(0.75);
    }
    // Flat against both ends: no step at the edge, no line where it lands on clear.
    expect(slopes[0]).toBeLessThan(0.5);
    expect(slopes.at(-1)).toBeLessThan(0.5);
  });

  it('reads past the widest gutter a strip bleeds through', () => {
    expect(FADE_SIZE.row).toBeGreaterThan(SHEET_GUTTER + 8);
  });

  it('paints each surface in its own token', () => {
    expect(gradientOf(fadeStyle(surfaceFill('base'), 'left')).colorStops[0].color).toBe(
      tokenRgba('--ink-900', 1),
    );
    expect(gradientOf(fadeStyle(surfaceFill('sunken'), 'top')).colorStops[0].color).toBe(
      tokenRgba('--ink-850', 1),
    );
  });

  it('anchors to its own edge, sized for a row or an area', () => {
    expect(fadeStyle(surfaceFill('base'), 'left')).toMatchObject({
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: FADE_SIZE.row,
    });
    expect(fadeStyle(surfaceFill('base'), 'bottom')).toMatchObject({
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: FADE_SIZE.area,
    });
    expect(gradientOf(fadeStyle(surfaceFill('base'), 'top')).direction).toBe('to bottom');
    expect(gradientOf(fadeStyle(surfaceFill('base'), 'bottom')).direction).toBe('to top');
  });

  it('hands back the same object every time, so a re-render sends nothing new', () => {
    expect(fadeStyle(surfaceFill('sunken'), 'right')).toBe(
      fadeStyle(surfaceFill('sunken'), 'right'),
    );
  });
});

describe('tintedFill', () => {
  it('lays a translucent class over the surface under it, channel by channel', () => {
    // bg-red-500/10 on a card: 239·0.1 + 18·0.9 = 40.1, 68·0.1 + 18·0.9 = 23,
    // 68·0.1 + 21·0.9 = 25.7.
    expect(tintedFill(surfaceFill('raised'), { token: '--red-500', alpha: 0.1 })).toBe('40 23 26');
    // bg-ink-850/40 on a card.
    expect(tintedFill(surfaceFill('raised'), { token: '--ink-850', alpha: 0.4 })).toBe('16 16 19');
  });

  it('is the surface itself at 0 % and the tint itself at 100 %', () => {
    const red = { token: '--red-500', alpha: 0 };
    expect(tintedFill(surfaceFill('base'), red)).toBe(surfaceFill('base'));
    expect(tintedFill(surfaceFill('base'), { ...red, alpha: 1 })).toBe(THEME_VARS['--red-500']);
  });

  // The tint must be the colour the class paints, or the fade would end in
  // another red than the row's.
  it("composites Tailwind's own red-500, the one the classes read", () => {
    const load = createRequire(import.meta.url);
    const theme = resolveConfig(load('../../../tailwind.config.js')).theme as unknown as {
      colors: { red: Record<string, string> };
    };
    const hex = theme.colors.red[500];
    const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
    expect(THEME_VARS['--red-500']).toBe(channels);
  });

  it('fades a tinted row into its own composite, opaque at the edge', () => {
    const fill = tintedFill(surfaceFill('raised'), { token: '--red-500', alpha: 0.1 });
    const g = gradientOf(fadeStyle(fill, 'right'));
    expect(g.colorStops[0].color).toBe('rgba(40,23,26,1)');
    expect(g.colorStops.at(-1)?.color).toBe('rgba(40,23,26,0)');
  });
});

describe('easedRamp', () => {
  // The hold button's soft leading edge: its fill's own tint, eased into nothing.
  it('runs one colour from the given alpha to clear on the same curve', () => {
    const [ramp] = easedRamp(THEME_VARS['--red-500'], 0.3, 'to right') as Gradient[];
    expect(ramp.direction).toBe('to right');
    expect(ramp.colorStops[0].color).toBe(fillRgba(THEME_VARS['--red-500'], 0.3));
    expect(ramp.colorStops.at(-1)?.color).toBe(fillRgba(THEME_VARS['--red-500'], 0));
    const full = curveOf(fadeStyle(surfaceFill('base'), 'left'));
    ramp.colorStops.forEach((stop, i) => {
      const alpha = Number(/,([\d.]+)\)$/.exec(stop.color)?.[1]);
      expect(alpha).toBeCloseTo(full[i].alpha * 0.3, 3);
    });
  });
});
