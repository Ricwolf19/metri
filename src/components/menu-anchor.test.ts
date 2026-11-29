import { describe, expect, it } from 'vitest';

import { menuAnchor } from './menu-anchor';

describe('menuAnchor', () => {
  it('hangs the dropdown under its trigger, right edges aligned', () => {
    // A 31.5 dp gear at the row's trailing edge (360 dp phone, 17.5 dp gutter).
    const gear = { x: 311, y: 40, width: 31.5, height: 31.5 };
    expect(menuAnchor(gear, 360, 24)).toEqual({ top: 77.5, right: 17.5 });
  });

  // The trigger's row scrolls with a tab's content: the dropdown follows it.
  it('follows the trigger when the page has scrolled', () => {
    const scrolled = { x: 311, y: 4, width: 31.5, height: 31.5 };
    expect(menuAnchor(scrolled, 360, 24).top).toBe(41.5);
  });

  it('never runs the dropdown into the screen edge', () => {
    const flush = { x: 330, y: 40, width: 31.5, height: 31.5 };
    expect(menuAnchor(flush, 360, 24).right).toBe(8);
  });

  it('falls back to the row at rest when the trigger has no frame yet', () => {
    expect(menuAnchor({ x: 0, y: 0, width: 0, height: 0 }, 360, 24)).toEqual({
      top: 76,
      right: 17.5,
    });
  });
});
