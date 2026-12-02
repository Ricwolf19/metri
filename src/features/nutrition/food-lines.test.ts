import { describe, expect, it } from 'vitest';

import { draftFromLine, lineFromDraft, lineGrams, linesFromDrafts } from './food-lines';

const OATS = {
  foodId: 'oats-raw',
  name: 'Oats',
  grams: 60,
  kcal: 228,
  proteinG: 10.2,
  carbsG: 39.6,
  fatG: 4,
  fiberG: 6,
};
const COFFEE = {
  foodId: null,
  name: 'Coffee',
  grams: null,
  kcal: 5,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
  fiberG: 0,
};

describe('food lines', () => {
  it('reads typed grams as a real amount, a tenth at most', () => {
    expect(lineGrams('80')).toBe(80);
    expect(lineGrams('80,25')).toBe(80.3);
    expect(lineGrams('0')).toBeNull();
    expect(lineGrams('')).toBeNull();
    expect(lineGrams('20000')).toBeNull();
  });

  it('gives back the line it was made from, untouched', () => {
    expect(lineFromDraft(draftFromLine(OATS, 'a'))).toEqual(OATS);
    expect(lineFromDraft(draftFromLine(COFFEE, 'b'))).toEqual(COFFEE);
  });

  it('rescales a weighed line to a new amount from its own snapshot', () => {
    const draft = { ...draftFromLine(OATS, 'a'), grams: '90' };
    expect(lineFromDraft(draft)).toEqual({
      ...OATS,
      grams: 90,
      kcal: 342,
      proteinG: 15.3,
      carbsG: 59.4,
      fatG: 6,
      fiberG: 9,
    });
  });

  it('keeps a quick add as typed: it has no weight to rescale', () => {
    const draft = draftFromLine(COFFEE, 'b');
    expect(draft.grams).toBe('');
    expect(draft.per100).toBeNull();
  });

  it('holds back the whole list while one amount is not one, or when it is empty', () => {
    const good = draftFromLine(OATS, 'a');
    expect(linesFromDrafts([good, draftFromLine(COFFEE, 'b')])).toHaveLength(2);
    expect(linesFromDrafts([good, { ...good, key: 'c', grams: 'abc' }])).toBeNull();
    expect(linesFromDrafts([])).toBeNull();
  });
});
