import { describe, expect, it } from 'vitest';

import {
  FIT_CAP,
  FLING_VELOCITY,
  MIN_LIMIT,
  SHEET_RADIUS,
  atFullStop,
  ceilingOf,
  computeStops,
  isExpanded,
  keyboardCover,
  keyboardLift,
  keyboardLimit,
  nearestStop,
  pct,
  restStop,
  scrimOpacity,
  screenShare,
  sheetSize,
  sheetTranslate,
  statusPad,
  toggleTarget,
  type Bounds,
} from './sheet-math';

/** A 1000 dp screen with a 50 dp status bar: the content stops at 950. */
const FRAME = { height: 1000, top: 50 };
const FULL = FRAME.height;
const CEILING = ceilingOf(FRAME);
const BAR = 34;

const grow = { expandable: true, overflows: true, openFull: false };

describe('pct', () => {
  it('reads a percentage string as a share', () => {
    expect(pct('55%')).toBe(0.55);
  });

  it('clamps to 0.2–1', () => {
    expect(pct('5%')).toBe(0.2);
    expect(pct('140%')).toBe(1);
  });
});

describe('computeStops', () => {
  // The header's ^ means "full screen" on every sheet that can grow: a picker's
  // 92 % stopped short of it, with the screen behind showing above.
  it('dedupes and sorts explicit stops, the top one taken to the full screen', () => {
    const b = computeStops(['92%', '50%', '50%'], FRAME, grow);
    expect(b.stops).toEqual([500, FULL]);
    expect(b.min).toBe(500);
    expect(b.max).toBe(FULL);
  });

  it('keeps the stops between the first and the top as written', () => {
    const b = computeStops(['30%', '60%', '80%'], FRAME, grow);
    expect(b.stops).toEqual([300, 600, FULL]);
  });

  // Owner's call, 2026-12-03: the weight sheet, one stop, had no way to full size.
  it('gives a single-stop sheet that overflows a full stop', () => {
    const b = computeStops(['80%'], FRAME, grow);
    expect(b).toMatchObject({ min: 800, max: FULL, stops: [800, FULL] });
  });

  it('gives the content-sized default the full stop above its fit cap once it overflows', () => {
    const b = computeStops(undefined, FRAME, grow);
    expect(b).toMatchObject({ min: FULL * FIT_CAP, max: FULL, stops: [FULL * FIT_CAP, FULL] });
  });

  it('keeps the content-sized default at its fit cap while the content fits', () => {
    const b = computeStops(undefined, FRAME, { ...grow, overflows: false });
    expect(b).toMatchObject({ min: FULL * FIT_CAP, max: FULL * FIT_CAP, stops: [FULL * FIT_CAP] });
  });

  // A stop reaching the status bar would leave a sliver of scrim above a
  // sheet that reads as full: it IS the full stop.
  it('takes a stop that reaches the status bar to the full screen', () => {
    expect(computeStops(['100%'], FRAME, grow).stops).toEqual([FULL]);
    expect(computeStops(['96%'], FRAME, grow).stops).toEqual([FULL]);
    expect(computeStops(['50%', '96%'], FRAME, grow).stops).toEqual([500, FULL]);
  });

  it('never grows a sheet whose only stop is already the full screen', () => {
    expect(computeStops(['100%'], FRAME, grow)).toMatchObject({ min: FULL, max: FULL });
  });

  it('offers a single stop when not expandable', () => {
    const b = computeStops(['50%', '92%'], FRAME, { ...grow, expandable: false });
    expect(b).toMatchObject({ min: 500, max: 500, stops: [500] });
    expect(computeStops(undefined, FRAME, { ...grow, expandable: false }).stops).toEqual([
      FULL * FIT_CAP,
    ]);
  });

  it('offers a single stop until the content overflows the first one', () => {
    const b = computeStops(['50%', '92%'], FRAME, { ...grow, overflows: false });
    expect(b).toMatchObject({ min: 500, max: 500, stops: [500] });
  });

  it('rises at the first stop, or at the full screen for an openFull sheet', () => {
    expect(computeStops(['50%', '100%'], FRAME, grow).open).toBe(500);
    // Before the content is known: it hugs shorter content up to the ceiling.
    const before = computeStops(['50%', '100%'], FRAME, {
      ...grow,
      overflows: false,
      openFull: true,
    });
    expect(before).toMatchObject({ open: FULL, max: 500 });
    expect(computeStops(['50%', '100%'], FRAME, { ...grow, openFull: true }).open).toBe(FULL);
    // Not expandable, it never opens past its first stop.
    expect(
      computeStops(['50%', '100%'], FRAME, { expandable: false, overflows: true, openFull: true })
        .open,
    ).toBe(500);
  });
});

describe('keyboardLimit', () => {
  it('leaves the limit alone with the keyboard closed', () => {
    expect(keyboardLimit(600, 0, CEILING)).toBe(600);
  });

  it('keeps a shorter sheet whole while it fits between the keyboard and the ceiling', () => {
    // The spotlight's 60 %: it used to drop to 300 here, with 350 free above it.
    expect(keyboardLimit(600, -300, CEILING)).toBe(600);
  });

  it('shrinks a tall sheet to the room left above the keyboard', () => {
    expect(keyboardLimit(920, -300, CEILING)).toBe(CEILING - 300);
  });

  // The lift tucks the bottom safe area behind the keyboard: without it back,
  // a sheet at the ceiling dropped by the inset, a strip of scrim above it.
  it('counts the bottom safe area the keyboard covers as room', () => {
    expect(keyboardLimit(920, -300, CEILING, BAR)).toBe(CEILING - 300 + BAR);
    expect(keyboardLimit(600, -300, CEILING, BAR)).toBe(600);
  });

  it('floors at MIN_LIMIT', () => {
    expect(keyboardLimit(600, -850, CEILING)).toBe(MIN_LIMIT);
    expect(keyboardLimit(100, 0, CEILING)).toBe(MIN_LIMIT);
  });
});

const size = (limit: number, over: Partial<Parameters<typeof sheetSize>[0]> = {}) =>
  sheetSize({ limit, kb: 0, cover: 0, frame: FRAME, stretch: 0, fill: false, ...over });

/**
 * Where the sheet's top edge sits, open, with content that overflows its cap:
 * the screen's bottom, lifted by the keyboard, less the surface's height.
 */
const topEdge = (limit: number, kb: number, progress: number, stretch = 1) => {
  const cover = keyboardCover(BAR, progress);
  const { maxHeight } = size(limit, { kb, cover, stretch });
  return FULL + keyboardLift(sheetTranslate(1, limit, 0), kb, BAR, progress) - maxHeight;
};

describe('sheetSize', () => {
  it('only caps a content sheet, so it hugs what it holds', () => {
    expect(size(920)).toEqual({ maxHeight: 920, minHeight: 0, paddingTop: 0 });
  });

  // Once the content overflowed the first stop, ^ must fill the screen even
  // where the content ends sooner: the full stop is a screen, not a card.
  it('stretches a sheet whose content overflowed to its stop', () => {
    expect(size(600, { stretch: 1 })).toEqual({ maxHeight: 600, minHeight: 600, paddingTop: 0 });
    expect(size(600, { stretch: 0.5 }).minHeight).toBe(300);
  });

  // The session's "add exercise" sheet hosts a FlashList, which has no height
  // of its own: capped only, it opened as its title and search, no list at all.
  it('gives a fill sheet its whole cap as its height', () => {
    expect(size(920, { fill: true })).toEqual({
      maxHeight: 920,
      minHeight: 920,
      paddingTop: 0,
      height: 920,
    });
  });

  it('shrinks a fill sheet to the room the keyboard leaves', () => {
    expect(size(920, { fill: true, kb: -300 }).height).toBe(CEILING - 300);
    expect(size(920, { fill: true, kb: -850 }).height).toBe(MIN_LIMIT);
  });

  // Owner's call, 2026-12-03: at full the sheet takes the whole screen, no
  // space left at the top — its surface runs under the status bar and pads its
  // header below it.
  it('takes the whole screen at the full stop, its header below the status bar', () => {
    expect(size(FULL, { stretch: 1 })).toEqual({
      maxHeight: FULL,
      minHeight: FULL,
      paddingTop: FRAME.top,
    });
    expect(topEdge(FULL, 0, 0)).toBe(0);
  });

  it('keeps the full stop flush with the top of the screen with the keyboard up', () => {
    expect(topEdge(FULL, -300, 1)).toBe(0);
    // A stop under the full one keeps its top at the status bar's edge, never lower.
    expect(topEdge(900, -300, 1)).toBe(FRAME.top);
  });

  it('lets no content past the ceiling of a sheet that only hugs', () => {
    // An openFull sheet before its content is known: limit full, not stretched.
    expect(size(FULL)).toEqual({ maxHeight: CEILING, minHeight: 0, paddingTop: 0 });
  });
});

describe('statusPad', () => {
  it('pads only the part of the stop that runs under the status bar', () => {
    expect(statusPad(800, FRAME, 1)).toBe(0);
    expect(statusPad(CEILING + 20, FRAME, 1)).toBe(20);
    expect(statusPad(FULL, FRAME, 1)).toBe(FRAME.top);
  });

  it('pads nothing on a sheet that hugs its content', () => {
    expect(statusPad(FULL, FRAME, 0)).toBe(0);
  });
});

describe('screenShare', () => {
  it('squares the corners only over the last corner of the way to full', () => {
    expect(screenShare(FULL, FULL, 1)).toBe(1);
    expect(screenShare(FULL - SHEET_RADIUS, FULL, 1)).toBe(0);
    expect(screenShare(FULL - SHEET_RADIUS / 2, FULL, 1)).toBe(0.5);
    expect(screenShare(500, FULL, 1)).toBe(0);
  });

  // An openFull sheet too short to grow rests at the full limit but hugs its
  // content far below the top: it keeps its round corners.
  it('keeps a sheet that hugs its content round', () => {
    expect(screenShare(FULL, FULL, 0)).toBe(0);
  });
});

describe('atFullStop', () => {
  it('reads a stretched sheet at the full stop as a screen', () => {
    expect(atFullStop(FULL, FULL, 1)).toBe(true);
  });

  it('never reads a lower stop, or a sheet that hugs its content, as one', () => {
    expect(atFullStop(500, FULL, 1)).toBe(false);
    expect(atFullStop(FULL, FULL, 0)).toBe(false);
    expect(atFullStop(FULL, FULL, 0.5)).toBe(false);
  });
});

describe('keyboardCover', () => {
  it('covers none of the bottom inset with the keyboard down, all of it once up', () => {
    expect(keyboardCover(34, 0)).toBe(0);
    expect(keyboardCover(34, 1)).toBe(34);
    expect(keyboardCover(34, 0.5)).toBe(17);
  });

  it('is exactly the inset the lift tucks behind the keyboard', () => {
    // The sheet's bottom sits this far under the keyboard's edge: a list that
    // runs to the sheet's bottom keeps its fade that far up.
    const kb = -300;
    expect(keyboardLift(0, kb, 34, 0.5) - kb).toBe(keyboardCover(34, 0.5));
  });
});

describe('keyboardLift', () => {
  it('is the offset alone with the keyboard closed', () => {
    expect(keyboardLift(120, 0, 34, 0)).toBe(120);
  });

  it('lifts by the keyboard height and cancels the bottom inset when fully open', () => {
    expect(keyboardLift(120, -300, 34, 1)).toBe(120 - 300 + 34);
  });

  it('scales the inset term with progress mid-flight', () => {
    expect(keyboardLift(0, -150, 40, 0.5)).toBe(-130);
  });
});

describe('sheetTranslate', () => {
  it('rests closed a full cap below the edge and open at zero', () => {
    expect(sheetTranslate(0, 920, 0)).toBe(920);
    expect(sheetTranslate(1, 920, 0)).toBe(0);
  });

  it('adds the pull of a drag on top of the slide', () => {
    expect(sheetTranslate(1, 920, 80)).toBe(80);
    expect(sheetTranslate(0.5, 920, 80)).toBe(540);
  });
});

describe('scrimOpacity', () => {
  it('follows the rise alone: the measured height arriving mid-rise never moves it', () => {
    // Before layout the height is unknown (0); a frame later it is the content's.
    expect(scrimOpacity(0.3, 0, 0, 0.6)).toBeCloseTo(0.18);
    expect(scrimOpacity(0.3, 0, 300, 0.6)).toBeCloseTo(0.18);
    expect(scrimOpacity(0, 0, 300, 0.6)).toBe(0);
    expect(scrimOpacity(1, 0, 300, 0.6)).toBeCloseTo(0.6);
  });

  it('clears as a drag pulls the open sheet away', () => {
    expect(scrimOpacity(1, 150, 300, 0.6)).toBeCloseTo(0.3);
    expect(scrimOpacity(1, 600, 300, 0.6)).toBe(0);
  });
});

describe('toggleTarget', () => {
  const bounds: Bounds = { min: 500, max: FULL, stops: [500, FULL], full: FULL, open: 500 };

  it('takes a sheet at its first stop to the full screen, and a full one back', () => {
    expect(toggleTarget(500, bounds)).toBe(FULL);
    expect(toggleTarget(FULL, bounds)).toBe(500);
  });

  // A drag on the header may leave the sheet between stops: the chevron reads
  // where it is, not where it was sent last.
  it('reads where the sheet is after a drag', () => {
    expect(toggleTarget(600, bounds)).toBe(FULL);
    expect(toggleTarget(800, bounds)).toBe(500);
  });
});

describe('isExpanded', () => {
  const bounds: Bounds = { min: 500, max: FULL, stops: [500, FULL], full: FULL, open: 500 };

  it('points the chevron down only in the upper half of the range', () => {
    expect(isExpanded(FULL, bounds)).toBe(true);
    expect(isExpanded(500, bounds)).toBe(false);
  });

  it('never reads a sheet with one stop as expanded', () => {
    expect(isExpanded(500, { min: 500, max: 500, stops: [500], full: FULL, open: 500 })).toBe(
      false,
    );
  });
});

describe('nearestStop', () => {
  it('rests a drag on the stop nearest where it was let go', () => {
    expect(nearestStop(560, [500, FULL])).toBe(500);
    expect(nearestStop(800, [500, FULL])).toBe(FULL);
    expect(nearestStop(100, [500, FULL])).toBe(500);
  });
});

describe('restStop', () => {
  const stops = [300, 600, FULL];
  const swipe = FLING_VELOCITY + 1;

  // A swipe down from the full screen collapses the sheet to its first stop;
  // it never closes it (the pan holds the drag at the first stop from there).
  it('takes a swipe down from full to the stop below, the first of two', () => {
    expect(restStop(FULL - 40, swipe, [500, FULL])).toBe(500);
    expect(restStop(FULL - 40, swipe, stops)).toBe(600);
    expect(restStop(300, swipe, stops)).toBe(300);
  });

  it('takes a swipe up to the stop above', () => {
    expect(restStop(320, -swipe, stops)).toBe(600);
    expect(restStop(FULL, -swipe, stops)).toBe(FULL);
  });

  it('rests a slow drag on the nearest stop', () => {
    expect(restStop(FULL - 40, 200, [500, FULL])).toBe(FULL);
    expect(restStop(560, -200, [500, FULL])).toBe(500);
  });
});
