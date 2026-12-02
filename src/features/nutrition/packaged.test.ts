import { describe, expect, it } from 'vitest';

import { canonicalCode } from './barcode';
import {
  decodeRow,
  findPackaged,
  findRow,
  packagedFood,
  packagedFoodById,
  packagedFoodName,
  packagedProductById,
  packagedRowById,
} from './packaged';
import { packagedRows } from './packaged.data';

// Sorted as text, as the build writes them: '75007614' before '7501…'.
const ROWS = [
  '0012345000065|Galletas|Marca E||||400|6|70|10',
  '0042100005264|Mayonesa|McCormick|390 g|15||700|1|1.5|77|0||11|560',
  '75007614|Coca cola|Coca-Cola|600ml|100|ml|42|0|10.6|0',
  '7501030467090|Pan Bimbo cero|Bimbo|610 g|55.5||203|10.7|36.9|1.7|6.1|4.2|0.4|176',
  '7501055300846|Leche entera|Lala|1 l|250|ml|62|3.1|4.8|3.3',
  // A name only: no energy, or no macros.
  '7509999999973|Sabritas|Sabritas|45 g',
  '7509999999980|Jugo|Jumex|||ml|50||12|',
];

describe('findRow', () => {
  it('finds every row by its code, and nothing for a code not listed', () => {
    for (const row of ROWS) expect(findRow(ROWS, row.split('|')[0])).toBe(row);
    expect(findRow(ROWS, '7501055300853')).toBeNull();
    expect(findRow(ROWS, '0000000000000')).toBeNull();
    expect(findRow([], '75007614')).toBeNull();
  });
});

describe('decodeRow', () => {
  it('reads a product per 100 g, its unknowns null', () => {
    expect(decodeRow(ROWS[1])).toEqual({
      kind: 'product',
      product: {
        code: '0042100005264',
        name: 'Mayonesa',
        brand: 'McCormick',
        quantity: '390 g',
        servingG: 15,
        perMl: false,
        kcal: 700,
        proteinG: 1,
        carbsG: 1.5,
        fatG: 77,
        fiberG: 0,
        sugarsG: null,
        satFatG: 11,
        sodiumMg: 560,
      },
    });
  });

  it('reads a drink per 100 ml', () => {
    const hit = decodeRow(ROWS[4]);
    expect(hit?.kind === 'product' && hit.product).toMatchObject({ perMl: true, servingG: 250 });
  });

  it('reads a row without energy or without one of its macros as partial, what it states kept', () => {
    expect(decodeRow(ROWS[5])).toEqual({
      kind: 'partial',
      row: {
        code: '7509999999973',
        name: 'Sabritas',
        brand: 'Sabritas',
        quantity: '45 g',
        servingG: null,
        perMl: false,
        kcal: null,
        proteinG: null,
        carbsG: null,
        fatG: null,
        fiberG: null,
        sugarsG: null,
        satFatG: null,
        sodiumMg: null,
      },
    });
    expect(decodeRow(ROWS[6])).toMatchObject({
      kind: 'partial',
      row: { name: 'Jugo', brand: 'Jumex', perMl: true, kcal: 50, proteinG: null, carbsG: 12 },
    });
  });
});

describe('findPackaged', () => {
  it('answers with the first code the extract holds, in the order given', () => {
    // An EAN-8 reading that is not listed, then the UPC-E's expansion that is.
    expect(findPackaged(['01234565', '0012345000065'], ROWS)).toMatchObject({
      kind: 'product',
      product: { name: 'Galletas' },
    });
    expect(findPackaged(['75007614', '0042100005264'], ROWS)).toMatchObject({
      product: { name: 'Coca cola' },
    });
    expect(findPackaged(['7501055300853'], ROWS)).toBeNull();
    expect(findPackaged([], ROWS)).toBeNull();
  });
});

describe('packagedFood', () => {
  it('logs a product by its off: id at the package’s serving, an unknown fiber as 0', () => {
    const hit = findPackaged(['7501055300846'], ROWS);
    if (hit?.kind !== 'product') throw new Error('not found');
    expect(packagedFood(hit.product)).toEqual({
      id: 'off:7501055300846',
      name: 'Leche entera',
      brand: 'Lala',
      servingG: 250,
      source: 'packaged',
      kcal: 62,
      proteinG: 3.1,
      carbsG: 4.8,
      fatG: 3.3,
      fiberG: 0,
    });
  });

  it('falls back to 100 g without a serving on the package', () => {
    expect(packagedFoodById('off:0012345000065', ROWS)?.servingG).toBe(100);
  });

  it('resolves only an off: id the extract lists as a product', () => {
    expect(packagedProductById('off:7501030467090', ROWS)?.name).toBe('Pan Bimbo cero');
    expect(packagedFoodById('off:7509999999973', ROWS)).toBeNull();
    expect(packagedFoodById('off:7501055300853', ROWS)).toBeNull();
    expect(packagedFoodById('rice-white', ROWS)).toBeNull();
  });

  it('starts a new food from any listed row, a partial one included', () => {
    expect(packagedRowById('off:7509999999980', ROWS)).toMatchObject({ name: 'Jugo', kcal: 50 });
    expect(packagedRowById('off:75007614', ROWS)).toMatchObject({ name: 'Coca cola' });
    expect(packagedRowById('off:7501055300853', ROWS)).toBeNull();
    expect(packagedRowById('own-food-id', ROWS)).toBeNull();
  });
});

describe('the bundled extract', () => {
  it('is sorted by code, one row per canonical code, every row readable', () => {
    const rows = packagedRows();
    expect(rows.length).toBeGreaterThan(10_000);
    let previous = '';
    for (const row of rows) {
      const code = row.split('|')[0];
      // Strictly ascending as text: what the binary search relies on.
      expect(code > previous).toBe(true);
      expect(canonicalCode(code)).toBe(code);
      expect(decodeRow(row)).not.toBeNull();
      previous = code;
    }
  });
});

describe('packagedFoodName', () => {
  it('names an own food made from a package with its brand after a comma', () => {
    expect(packagedFoodName({ name: 'Pan blanco', brand: 'Bimbo' })).toBe('Pan blanco, Bimbo');
    expect(packagedFoodName({ name: 'Pan Bimbo cero', brand: 'Bimbo' })).toBe('Pan Bimbo cero');
    expect(packagedFoodName({ name: 'Leche entera', brand: null })).toBe('Leche entera');
  });

  it('fits the 60 characters a food’s name holds, the brand going first', () => {
    const long = 'Galletas de avena con chispas de chocolate y nuez, sin azúcar añadido';
    expect(packagedFoodName({ name: long, brand: 'Gamesa' })).toBe(long.slice(0, 60).trim());
  });
});
