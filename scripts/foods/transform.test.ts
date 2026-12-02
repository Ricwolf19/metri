import { describe, expect, it } from 'vitest';

import { catalogFoods } from '../../src/features/nutrition/catalog';
import {
  avoidedWords,
  categoryOf,
  cleanName,
  englishNames,
  fnddsId,
  MAX_PORTIONS,
  nutrientsOf,
  pickPortions,
  shipsFndds,
  srPortionText,
  twinOf,
} from './transform';

const nutrient = (id: number, amount: number | null) => ({ nutrient: { id }, amount });

describe('nutrientsOf', () => {
  it('reads the label per 100 g, a tenth of a gram and whole milligrams', () => {
    expect(
      nutrientsOf([
        nutrient(1008, 195),
        nutrient(1003, 10.62),
        nutrient(1005, 14.94),
        nutrient(1004, 10.66),
        nutrient(1079, 2.1),
        nutrient(2000, 1.14),
        nutrient(1258, 5.07),
        nutrient(1093, 366.4),
        nutrient(1162, 3), // vitamin C: not kept
      ]),
    ).toEqual({
      kcal: 195,
      proteinG: 10.6,
      carbsG: 14.9,
      fatG: 10.7,
      fiberG: 2.1,
      sugarsG: 1.1,
      satFatG: 5.1,
      sodiumMg: 366,
    });
  });

  it('leaves what USDA does not list as null, never 0', () => {
    const n = nutrientsOf([nutrient(1008, 52), nutrient(2000, null)]);
    expect(n.kcal).toBe(52);
    expect(n.sugarsG).toBeNull();
    expect(n.sodiumMg).toBeNull();
  });
});

describe('shipsFndds', () => {
  const ok = nutrientsOf([nutrient(1008, 100)]);
  it('ships food with an energy value', () => {
    expect(
      shipsFndds({ foodCode: '58100360', wweia: 'Other Mexican mixed dishes', nutrients: ok }),
    ).toBe(true);
  });

  it('drops infant food, plain water, recipe parts and foods without energy', () => {
    expect(
      shipsFndds({ foodCode: '11710000', wweia: 'Formula, ready-to-feed', nutrients: ok }),
    ).toBe(false);
    expect(shipsFndds({ foodCode: '67100100', wweia: 'Baby food: fruit', nutrients: ok })).toBe(
      false,
    );
    expect(shipsFndds({ foodCode: '94000100', wweia: 'Tap water', nutrients: ok })).toBe(false);
    expect(shipsFndds({ foodCode: '99991410', wweia: 'Not included', nutrients: ok })).toBe(false);
    expect(shipsFndds({ foodCode: '89901000', wweia: 'Not included', nutrients: ok })).toBe(false);
    expect(shipsFndds({ foodCode: '58100360', wweia: 'Pizza', nutrients: nutrientsOf([]) })).toBe(
      false,
    );
  });
});

describe('categoryOf', () => {
  it.each([
    ['Milk, whole', 'dairy'],
    ['Plant-based milk', 'dairy'],
    ['Cheese', 'dairy'],
    ['Eggs and omelets', 'protein'],
    ['Chicken, whole pieces', 'protein'],
    ['Fish', 'protein'],
    ['Beans, peas, legumes', 'legumes'],
    ['Nuts and seeds', 'fats'],
    ['Tortillas', 'grains'],
    ['Rice', 'grains'],
    ['Bananas', 'fruit'],
    ['Tomatoes', 'vegetables'],
    ['Burritos and tacos', 'other'],
    ['Rice mixed dishes', 'other'],
    ['Fish sandwiches', 'other'],
    ['Soft drinks', 'other'],
  ])('%s → %s', (wweia, category) => {
    expect(categoryOf(wweia)).toBe(category);
  });
});

describe('English names', () => {
  it('drops "NFS", which tells a lifter nothing', () => {
    expect(cleanName('Tortilla, NFS')).toBe('Tortilla');
    expect(cleanName('Taco, corn tortilla, beef, cheese')).toBe(
      'Taco, corn tortilla, beef, cheese',
    );
  });

  it("keeps USDA's words where dropping NFS would make two foods one", () => {
    expect(englishNames(['Popsicle, NFS', 'Popsicle', 'Taco, NFS'])).toEqual([
      'Popsicle, NFS',
      'Popsicle',
      'Taco',
    ]);
  });
});

describe('pickPortions', () => {
  it('keeps household measures lightest first, each weight once by its shortest name', () => {
    expect(
      pickPortions([
        { text: '1 cup', grams: 244 },
        { text: '1 individual container', grams: 244 },
        { text: '1 tablespoon', grams: 15.04 },
        { text: '1 cup, NFS', grams: 230 },
      ]),
    ).toEqual([
      { text: '1 tablespoon', grams: 15 },
      { text: '1 cup', grams: 244 },
    ]);
  });

  it('drops weights in disguise, USDA bookkeeping and what Spanish cannot read', () => {
    expect(
      pickPortions([
        { text: '1 oz', grams: 28.35 },
        { text: '1 fl oz (no ice)', grams: 30 },
        { text: '1 oz yields', grams: 20 },
        { text: '1 cubic inch', grams: 17 },
        { text: '1 individual school container', grams: 200 },
        { text: '1 jar Gerber Second Food (4 oz)', grams: 113 },
        { text: '1 large', grams: 0 },
        { text: '1 cup (8 fl oz)', grams: 240 },
      ]),
    ).toEqual([{ text: '1 cup (8 fl oz)', grams: 240 }]);
  });

  it(`keeps at most ${MAX_PORTIONS}`, () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      text: `${i + 1} cups`,
      grams: (i + 1) * 100,
    }));
    expect(pickPortions(many)).toHaveLength(MAX_PORTIONS);
  });
});

describe('srPortionText', () => {
  it('writes a whole amount as it is and a kitchen fraction as a fraction', () => {
    expect(srPortionText(1, 'cup, chopped')).toBe('1 cup, chopped');
    expect(srPortionText(0.5, 'cup')).toBe('1/2 cup');
    expect(srPortionText(1.5, 'cup')).toBe('1 1/2 cup');
  });

  // "0.67" would read as 67 in Mexico, where the point groups thousands.
  it('never writes a decimal point', () => {
    expect(srPortionText(0.3, 'cup')).toBeNull();
    expect(srPortionText(1, ' ')).toBeNull();
  });
});

describe('twinOf', () => {
  const staples = [
    { id: 'tortilla-corn', en: 'Corn tortilla', es: 'Tortilla de maíz' },
    { id: 'milk-whole', en: 'Whole milk', es: 'Leche entera' },
  ];
  it('finds the staple an FNDDS food repeats, by either name', () => {
    expect(twinOf(staples, { en: 'Tortilla, corn', es: 'Tortilla de maiz' })?.id).toBe(
      'tortilla-corn',
    );
    expect(twinOf(staples, { en: 'Whole milk', es: 'Leche, entera' })?.id).toBe('milk-whole');
    expect(twinOf(staples, { en: 'Milk, whole', es: 'Leche semidescremada' })).toBeUndefined();
  });
});

describe('fnddsId', () => {
  it('keys a food by its USDA food code, which survives a new FNDDS release', () => {
    expect(fnddsId('58100360')).toBe('fndds-58100360');
  });
});

describe('the Spanish names', () => {
  it('flags a word another country uses, and lets Mexico say "tomate verde"', () => {
    expect(avoidedWords('Ensalada de tomate')).toHaveLength(1);
    expect(avoidedWords('Salsa de tomate verde')).toEqual([]);
    expect(avoidedWords('Jugo de durazno')).toEqual([]);
    expect(avoidedWords('Zumo de melocotón')).toHaveLength(2);
  });

  // The glossary holds every shipped name, so no batch drifts into another country's Spanish.
  it('reads Mexican in every food the catalogue ships', () => {
    const off = catalogFoods().flatMap((f) => {
      const words = avoidedWords(f.es);
      return words.length ? [`${f.id} "${f.es}": ${words.join(', ')}`] : [];
    });
    expect(off).toEqual([]);
  });
});
