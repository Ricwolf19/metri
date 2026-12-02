import { describe, expect, it } from 'vitest';

import { decodeRow } from '../../src/features/nutrition/packaged';
import {
  csvColumns,
  dedupe,
  encodeRecord,
  energyFits,
  energyKcal,
  fromCsvRow,
  normaliseProduct,
  productBrand,
  productName,
  sodiumMg,
  soldInMexico,
  type OffProduct,
  type OffRecord,
} from './normalise';

/** A Bimbo loaf as OFF lists it (values per 100 g). */
const BREAD: OffProduct = {
  code: '7501030467090',
  product_name: 'Pan blanco',
  product_name_es: 'Pan Bimbo cero',
  brands: 'Bimbo, GRUPO BIMBO S.A. B. DE C.V.',
  quantity: '610 g',
  serving_quantity: 55.5,
  nutrition_data_per: '100g',
  last_modified_t: 1796053748,
  nutriments: {
    'energy-kcal_100g': 203,
    'energy-kj_100g': 920.9,
    proteins_100g: 10.7,
    carbohydrates_100g: 36.9,
    fat_100g: 1.7,
    fiber_100g: 6.1,
    sugars_100g: 4.2,
    'saturated-fat_100g': 0.4,
    sodium_100g: 0.176,
    salt_100g: 0.44,
  },
};

const keep = (p: OffProduct): OffRecord => {
  const verdict = normaliseProduct(p);
  if (verdict.kind !== 'keep') throw new Error(`dropped: ${verdict.reason}`);
  return verdict.record;
};

describe('normaliseProduct', () => {
  it('keeps a product with its Spanish name, front brand and per-100 g label', () => {
    const verdict = normaliseProduct(BREAD);
    expect(verdict).toEqual({
      kind: 'keep',
      downgraded: null,
      record: {
        code: '7501030467090',
        name: 'Pan Bimbo cero',
        brand: 'Bimbo',
        quantity: '610 g',
        servingG: 55.5,
        perMl: false,
        kcal: 203,
        proteinG: 10.7,
        carbsG: 36.9,
        fatG: 1.7,
        fiberG: 6.1,
        sugarsG: 4.2,
        satFatG: 0.4,
        sodiumMg: 176,
        modified: 1796053748,
      },
    });
  });

  it('turns kJ into kcal only when the kcal are missing', () => {
    expect(energyKcal({ 'energy-kcal_100g': 100, 'energy-kj_100g': 9999 })).toBe(100);
    expect(energyKcal({ 'energy-kj_100g': 418.4 })).toBeCloseTo(100);
    // OFF's plain `energy_100g` is kJ too.
    expect(energyKcal({ energy_100g: '836.8' })).toBeCloseTo(200);
    expect(energyKcal({})).toBeNull();
    const record = keep({
      ...BREAD,
      nutriments: { ...BREAD.nutriments, 'energy-kcal_100g': undefined },
    });
    expect(record.kcal).toBe(220);
  });

  it('reads sodium in mg, from the salt (× 400 mg a gram) when the sodium is not stated', () => {
    expect(sodiumMg({ sodium_100g: 0.25, salt_100g: 9 })).toBe(250);
    expect(sodiumMg({ salt_100g: 1.25 })).toBe(500);
    expect(sodiumMg({})).toBeNull();
    const record = keep({
      ...BREAD,
      nutriments: { ...BREAD.nutriments, sodium_100g: undefined, salt_100g: 0.5 },
    });
    expect(record.sodiumMg).toBe(200);
  });

  it('leaves what a label does not state unknown, never 0', () => {
    const record = keep({
      ...BREAD,
      serving_quantity: undefined,
      nutriments: {
        'energy-kcal_100g': 203,
        proteins_100g: 10.7,
        carbohydrates_100g: 36.9,
        fat_100g: 1.7,
      },
    });
    expect(record).toMatchObject({
      servingG: null,
      fiberG: null,
      sugarsG: null,
      satFatG: null,
      sodiumMg: null,
    });
    // A stated zero stays a zero.
    expect(keep({ ...BREAD, nutriments: { ...BREAD.nutriments, fiber_100g: 0 } }).fiberG).toBe(0);
  });

  it('reads numbers written as text, and drops a negative or impossible one', () => {
    const record = keep({
      ...BREAD,
      nutriments: {
        ...BREAD.nutriments,
        fiber_100g: '-1',
        sugars_100g: '120',
        proteins_100g: '9.5',
      },
    });
    expect(record).toMatchObject({ fiberG: null, sugarsG: null, proteinG: 9.5 });
  });

  it('never lets a part outweigh its whole', () => {
    const record = keep({
      ...BREAD,
      nutriments: { ...BREAD.nutriments, sugars_100g: 50, 'saturated-fat_100g': 3 },
    });
    expect(record).toMatchObject({ sugarsG: null, satFatG: null });
  });

  it('marks a drink sold by the litre per 100 ml', () => {
    expect(keep({ ...BREAD, nutrition_data_per: '100ml' }).perMl).toBe(true);
    expect(
      keep({ ...BREAD, nutrition_data_per: 'serving', serving_quantity_unit: 'ml' }).perMl,
    ).toBe(true);
  });

  it('drops a product without a valid retail code or a name', () => {
    expect(normaliseProduct({ ...BREAD, code: '7501030467091' })).toEqual({
      kind: 'drop',
      reason: 'code',
    });
    expect(normaliseProduct({ ...BREAD, code: '12345' })).toMatchObject({ reason: 'code' });
    expect(
      normaliseProduct({ ...BREAD, product_name_es: ' ', product_name: '', generic_name: 'x' }),
    ).toEqual({ kind: 'drop', reason: 'name' });
  });

  it('spells a UPC-A as the EAN-13 a scan looks for', () => {
    expect(keep({ ...BREAD, code: '013000001243' }).code).toBe('0013000001243');
  });

  it('keeps only the name of a product whose numbers cannot be trusted', () => {
    const noEnergy = normaliseProduct({ ...BREAD, nutriments: { proteins_100g: 3 } });
    expect(noEnergy).toMatchObject({ kind: 'keep', downgraded: 'energy' });
    expect(noEnergy.kind === 'keep' && noEnergy.record.kcal).toBeNull();
    // kcal over what pure fat holds.
    expect(normaliseProduct({ ...BREAD, nutriments: { 'energy-kcal_100g': 3700 } })).toMatchObject({
      downgraded: 'energy',
    });
    // 60 g of protein and 70 g of carbohydrate in 100 g.
    expect(
      normaliseProduct({
        ...BREAD,
        nutriments: { ...BREAD.nutriments, proteins_100g: 60, carbohydrates_100g: 70 },
      }),
    ).toMatchObject({ downgraded: 'macros' });
    // Energy that the macros cannot make: 450 kcal from 206 kcal of macros.
    expect(
      normaliseProduct({
        ...BREAD,
        nutriments: { ...BREAD.nutriments, 'energy-kcal_100g': 450 },
      }),
    ).toMatchObject({ downgraded: 'mismatch' });
  });
});

describe('energyFits', () => {
  it('counts polyols at 2.4 kcal and alcohol at 7', () => {
    // Sugar-free gum: 70 g of carbohydrate, all polyols.
    expect(energyFits(170, { proteinG: 0, carbsG: 70, fatG: 0, polyolsG: 70 })).toBe(true);
    // Tequila: no macros at all, 31.6 g of alcohol.
    expect(energyFits(220, { proteinG: 0, carbsG: 0, fatG: 0, alcoholG: 31.6 })).toBe(true);
    expect(energyFits(220, { proteinG: 0, carbsG: 0, fatG: 0 })).toBe(false);
  });

  it('tolerates rounding and fiber, not a label per serving read as per 100 g', () => {
    expect(energyFits(203, { proteinG: 10.7, carbsG: 36.9, fatG: 1.7 })).toBe(true);
    expect(energyFits(450, { proteinG: 10.7, carbsG: 36.9, fatG: 1.7 })).toBe(false);
  });
});

describe('names and brands', () => {
  it('prefers the Spanish name, then the main one, then the generic names', () => {
    expect(productName({ product_name_es: 'Galletas', product_name: 'Cookies' })).toBe('Galletas');
    expect(productName({ product_name: 'Cookies', generic_name_es: 'Galletas' })).toBe('Cookies');
    expect(productName({ generic_name: 'Galletas de avena' })).toBe('Galletas de avena');
    // A number is no name: the next one is taken.
    expect(productName({ product_name: '95', generic_name: 'Cereal' })).toBe('Cereal');
    expect(productName({ product_name: '076750267156369333' })).toBeNull();
  });

  it('cleans the separator, line breaks and shouting', () => {
    expect(productName({ product_name: 'GALLETAS  MARÍAS\n| CAJA' })).toBe('Galletas marías caja');
    expect(productName({ product_name: 'Galletas MARÍAS' })).toBe('Galletas MARÍAS');
    expect(productName({ product_name: 'UHT' })).toBe('UHT');
    expect(productName({ product_name: 'x'.repeat(200) })?.length).toBe(80);
  });

  it('takes the brand on the front, not the company behind it', () => {
    expect(productBrand('Salsa Tamazula S.A. De C.V., Valentina')).toBe('Valentina');
    expect(productBrand('Lala')).toBe('Lala');
    expect(productBrand('Grupo Bimbo S.A.B. de C.V.')).toBe('Grupo Bimbo S.A.B. de C.V.');
    expect(productBrand(undefined)).toBeNull();
  });
});

describe('the CSV export', () => {
  const header = [
    'code',
    'url',
    'product_name',
    'generic_name',
    'quantity',
    'brands',
    'countries_tags',
    'serving_size',
    'serving_quantity',
    'last_modified_t',
    'energy-kj_100g',
    'energy-kcal_100g',
    'energy_100g',
    'fat_100g',
    'saturated-fat_100g',
    'carbohydrates_100g',
    'sugars_100g',
    'polyols_100g',
    'fiber_100g',
    'proteins_100g',
    'salt_100g',
    'sodium_100g',
    'alcohol_100g',
  ].join('\t');
  const layout = csvColumns(header);

  it('finds its columns by name, and refuses an export that lost one', () => {
    expect(layout).not.toBeNull();
    expect(csvColumns('code\tproduct_name')).toBeNull();
  });

  it('reads a Mexican drink sold by the litre as per 100 ml', () => {
    const line = [
      '75007614',
      'https://…',
      'Coca cola',
      '',
      '600ml',
      'Coca-Cola',
      'en:mexico,en:united-states',
      '100ml',
      '100',
      '1796053748',
      '',
      '42',
      '176',
      '0',
      '',
      '10.6',
      '10.6',
      '',
      '',
      '0',
      '',
      '0.01',
      '',
    ].join('\t');
    const product = fromCsvRow(layout!, line);
    expect(product).toMatchObject({ code: '75007614', nutrition_data_per: '100ml' });
    expect(keep(product!)).toMatchObject({
      name: 'Coca cola',
      kcal: 42,
      proteinG: 0,
      carbsG: 10.6,
      fatG: 0,
      fiberG: null,
      sodiumMg: 10,
      perMl: true,
      servingG: 100,
    });
  });

  it('keeps only what is sold in Mexico: listed there, or a GS1 Mexico code', () => {
    expect(soldInMexico('en:france', '3017620422003')).toBe(false);
    expect(soldInMexico('en:france,en:mexico', '3017620422003')).toBe(true);
    expect(soldInMexico('', '7501055300846')).toBe(true);
    expect(soldInMexico('en:spain', '750105530084')).toBe(false);
    const french = ['3017620422003', '', 'Nutella', '', '400 g', 'Ferrero', 'en:france']
      .concat(Array(16).fill(''))
      .join('\t');
    expect(fromCsvRow(layout!, french)).toBeNull();
  });
});

describe('the rows', () => {
  it('round-trips a product through the row the app reads', () => {
    const record = keep(BREAD);
    expect(encodeRecord(record)).toBe(
      '7501030467090|Pan Bimbo cero|Bimbo|610 g|55.5||203|10.7|36.9|1.7|6.1|4.2|0.4|176',
    );
    expect(decodeRow(encodeRecord(record))).toEqual({
      kind: 'product',
      product: {
        code: '7501030467090',
        name: 'Pan Bimbo cero',
        brand: 'Bimbo',
        quantity: '610 g',
        servingG: 55.5,
        perMl: false,
        kcal: 203,
        proteinG: 10.7,
        carbsG: 36.9,
        fatG: 1.7,
        fiberG: 6.1,
        sugarsG: 4.2,
        satFatG: 0.4,
        sodiumMg: 176,
      },
    });
  });

  it('writes a name-only row short, and the app reads it as a partial label', () => {
    const verdict = normaliseProduct({ ...BREAD, serving_quantity: undefined, nutriments: {} });
    const row = encodeRecord(verdict.kind === 'keep' ? verdict.record : (null as never));
    expect(row).toBe('7501030467090|Pan Bimbo cero|Bimbo|610 g');
    expect(decodeRow(row)).toMatchObject({
      kind: 'partial',
      row: { code: '7501030467090', name: 'Pan Bimbo cero', brand: 'Bimbo', kcal: null },
    });
  });

  it('keeps one row per code, the one with numbers, then the newer edit, sorted by code', () => {
    const a = keep(BREAD);
    const older = { ...a, name: 'Old', modified: 1 };
    const named = { ...a, name: 'Named', kcal: null, modified: 2e9 };
    const other = { ...a, code: '0013000001243' };
    expect(dedupe([older, a, named, other]).map((r) => [r.code, r.name])).toEqual([
      ['0013000001243', 'Pan Bimbo cero'],
      ['7501030467090', 'Pan Bimbo cero'],
    ]);
  });
});
