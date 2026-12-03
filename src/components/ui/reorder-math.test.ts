import { describe, expect, it } from 'vitest';

import {
  centredOffset,
  dropPending,
  itemCentre,
  moveItem,
  sameOrder,
  shownOrder,
  stepTargets,
} from './reorder-math';

describe('moveItem', () => {
  const list = ['a', 'b', 'c', 'd'];

  it('moves an item down: `to` is where it ends up', () => {
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(list, 1, 3)).toEqual(['a', 'c', 'd', 'b']);
  });

  it('moves an item up', () => {
    expect(moveItem(list, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(moveItem(list, 2, 1)).toEqual(['a', 'c', 'b', 'd']);
  });

  it('agrees with the reorderable list: from → to on the list as it was', () => {
    // The library reports a drop of row 1 just under row 3 as { from: 1, to: 3 }.
    expect(moveItem(['x', 'y', 'z', 'w'], 1, 3)).toEqual(['x', 'z', 'w', 'y']);
  });

  it('returns a copy and never mutates the source', () => {
    const source = [...list];
    const same = moveItem(source, 1, 1);
    expect(same).toEqual(list);
    expect(same).not.toBe(source);
    moveItem(source, 0, 3);
    expect(source).toEqual(list);
  });

  it('leaves the order alone for an index outside the list', () => {
    expect(moveItem(list, -1, 2)).toEqual(list);
    expect(moveItem(list, 1, 4)).toEqual(list);
    expect(moveItem([], 0, 0)).toEqual([]);
  });
});

describe('stepTargets', () => {
  it('offers both moves in the middle', () => {
    expect(stepTargets(1, 3)).toEqual({ earlier: 0, later: 2 });
  });

  it('offers no move past an end', () => {
    expect(stepTargets(0, 3)).toEqual({ earlier: null, later: 1 });
    expect(stepTargets(2, 3)).toEqual({ earlier: 1, later: null });
  });

  it('offers nothing for a single item, or one outside the list', () => {
    expect(stepTargets(0, 1)).toEqual({ earlier: null, later: null });
    expect(stepTargets(3, 3)).toEqual({ earlier: null, later: null });
  });
});

describe('sameOrder', () => {
  it('compares ids and their order', () => {
    expect(sameOrder(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameOrder(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameOrder(['a'], ['a', 'b'])).toBe(false);
    expect(sameOrder([], [])).toBe(true);
  });
});

describe('a pending drop', () => {
  const pending = { before: ['a', 'b', 'c'], after: ['b', 'c', 'a'] };

  it('stands in while the source still holds the order it had at the drop', () => {
    expect(dropPending(['a', 'b', 'c'], pending)).toBe(true);
    expect(shownOrder(['a', 'b', 'c'], pending)).toEqual(['b', 'c', 'a']);
  });

  it('gives way once the source shows the drop', () => {
    expect(dropPending(['b', 'c', 'a'], pending)).toBe(false);
    expect(shownOrder(['b', 'c', 'a'], pending)).toEqual(['b', 'c', 'a']);
  });

  // A set logged ahead of the order moves an exercise up: the source changed to a
  // third order, and the stale drop must not hide it.
  it('gives way to any other change of the source', () => {
    expect(shownOrder(['c', 'a', 'b'], pending)).toEqual(['c', 'a', 'b']);
    expect(shownOrder(['a', 'b', 'c', 'd'], pending)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('is the source when there is no drop', () => {
    expect(dropPending(['a'], null)).toBe(false);
    expect(shownOrder(['a'], null)).toEqual(['a']);
  });
});

describe('centredOffset', () => {
  it('puts x in the middle of the frame', () => {
    expect(centredOffset(500, 300, 1000)).toBe(350);
  });

  it('stays inside the scroll range', () => {
    expect(centredOffset(50, 300, 1000)).toBe(0);
    expect(centredOffset(990, 300, 1000)).toBe(700);
  });
});

describe('itemCentre', () => {
  it('adds up the widths before the item from the row start', () => {
    expect(itemCentre(17.5, [100, 80, 60], 0)).toBe(67.5);
    expect(itemCentre(17.5, [100, 80, 60], 2)).toBe(17.5 + 180 + 30);
  });

  it('counts an unmeasured width as nothing', () => {
    expect(itemCentre(0, [100, undefined, 60], 2)).toBe(130);
  });
});
