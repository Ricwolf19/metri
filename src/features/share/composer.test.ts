import { describe, expect, it } from 'vitest';

import { composerPreviewHeight, exportSize, settledPage } from './composer';

describe('exportSize', () => {
  // A fixed 1080 px wide, never the screen's density: a 2.6× phone used to
  // send a 884 px card and a 3.5× one a 1190 px card of the same view.
  it('sends every card 1080 px wide, a story 9:16 and a square 1:1', () => {
    expect(exportSize('summary', 'story')).toEqual({ width: 1080, height: 1920 });
    expect(exportSize('summary', 'square')).toEqual({ width: 1080, height: 1080 });
    expect(exportSize('records', 'story')).toEqual({ width: 1080, height: 1920 });
    expect(exportSize('records', 'square')).toEqual({ width: 1080, height: 1080 });
  });

  it('keeps the sticker its own shape whatever the format', () => {
    expect(exportSize('sticker', 'story')).toEqual({ width: 1080, height: 810 });
    expect(exportSize('sticker', 'square')).toEqual({ width: 1080, height: 810 });
  });
});

describe('composerPreviewHeight', () => {
  it('gives the preview what the sheet leaves the controls', () => {
    // 851 dp (a common phone): 92 % of it, less the composer's chrome.
    expect(composerPreviewHeight(851)).toBe(343);
  });

  it('never shrinks the card past reading, nor grows it past a thumb', () => {
    expect(composerPreviewHeight(640)).toBe(200);
    expect(composerPreviewHeight(1400)).toBe(440);
  });
});

describe('settledPage', () => {
  it('reads the page a swipe came to rest on', () => {
    expect(settledPage(0, 390, 3)).toBe(0);
    expect(settledPage(390, 390, 3)).toBe(1);
    expect(settledPage(402, 390, 3)).toBe(1);
    expect(settledPage(780, 390, 3)).toBe(2);
  });

  it('stays on the pages there are, measured or not', () => {
    expect(settledPage(-40, 390, 3)).toBe(0);
    expect(settledPage(5000, 390, 2)).toBe(1);
    expect(settledPage(390, 0, 3)).toBe(0);
  });
});
