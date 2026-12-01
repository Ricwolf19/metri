import { describe, expect, it } from 'vitest';

import { tokenHex } from '@/theme/tokens';

import {
  SWITCH_COLORS,
  SWITCH_GEOMETRY,
  switchHitSlop,
  thumbTravel,
  type SwitchSize,
} from './switch-style';

const SIZES: SwitchSize[] = ['sm', 'md'];

describe('switch geometry', () => {
  it.each(SIZES)('makes the %s track a 44 dp target either way', (size) => {
    const [width, height] = SWITCH_GEOMETRY[size].track;
    const slop = switchHitSlop(size);
    expect(height + slop.top + slop.bottom).toBeGreaterThanOrEqual(44);
    expect(width + slop.left + slop.right).toBeGreaterThanOrEqual(44);
  });

  it.each(SIZES)('slides the %s thumb from one padded end to the other', (size) => {
    const { track, thumb, pad } = SWITCH_GEOMETRY[size];
    expect(pad + thumbTravel(size) + thumb + pad).toBe(track[0]);
    expect(thumb + pad * 2).toBeLessThanOrEqual(track[1]);
  });
});

describe('switch palette', () => {
  // "Too brilliant" (owner's call, 2026-12-01): only the thumb is lime when on.
  it('keeps the track dark and gives the brand colour to the thumb alone', () => {
    const [, trackOn] = SWITCH_COLORS.track;
    const [thumbOff, thumbOn] = SWITCH_COLORS.thumb;
    expect(thumbOn).toBe(tokenHex('--brand'));
    expect(thumbOff).toBe(tokenHex('--ink-400'));
    const [r, g, b] = trackOn.match(/\d+/g)!.map(Number);
    // A lime tint over the card: green leads, nowhere near the brand's own 248.
    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
    expect(g).toBeLessThan(120);
  });

  it('changes every part between off and on', () => {
    for (const [off, on] of Object.values(SWITCH_COLORS)) expect(off).not.toBe(on);
  });
});
