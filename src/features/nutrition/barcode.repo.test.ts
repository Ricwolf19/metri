import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { customFoods, foodBarcodes } from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { createFoodWithCode, foodCodesQuery, linkBarcode, ownFoodByCodesQuery } =
  await import('./barcode.repo');
const { createCustomFood, deleteCustomFood } = await import('./food-log.repo');
const { scanResult } = await import('./scan');
const { findPackaged } = await import('./packaged');

const A = 'u-a';
const B = 'u-b';
const CODE = '7501030467090';
const LABEL = { kcal: 250, proteinG: 9, carbsG: 46, fatG: 3, fiberG: 2, servingG: 55 };

/** The extract as the scanner reads it, cut down to a product and a partial label. */
const ROWS = [
  `${CODE}|Pan Bimbo cero|Bimbo|610 g|55.5||203|10.7|36.9|1.7|6.1|4.2|0.4|176`,
  '7509999999973|Sabritas|Sabritas|45 g|||520',
];

const ownFor = (userId: string, codes: readonly string[]) =>
  ownFoodByCodesQuery(userId, codes).all()[0]?.food ?? null;

/** What a scan of `codes` opens for `userId`: the scanner's own lookup, in its order. */
const scan = (userId: string, codes: readonly string[]) =>
  scanResult(codes, ownFor(userId, codes), findPackaged(codes, ROWS));

beforeEach(() => {
  db.delete(foodBarcodes).run();
  db.delete(customFoods).run();
});

describe('a scan’s lookup order', () => {
  it('finds the bundled product while the lifter has no food of that code', () => {
    expect(scan(A, [CODE])).toMatchObject({
      kind: 'found',
      food: { id: `off:${CODE}`, name: 'Pan Bimbo cero', brand: 'Bimbo', source: 'packaged' },
    });
  });

  it('finds the lifter’s own food first once one carries the code', () => {
    createFoodWithCode(A, { name: 'Mi pan', ...LABEL }, CODE);
    expect(scan(A, [CODE])).toMatchObject({
      kind: 'found',
      food: { name: 'Mi pan', source: 'custom', kcal: 250, servingG: 55 },
    });
    // Another lifter's food is never theirs.
    expect(scan(B, [CODE])).toMatchObject({ food: { source: 'packaged' } });
  });

  it('finds an own food by any reading of the scan', () => {
    createFoodWithCode(A, { name: 'Galletas', ...LABEL }, '0012345000065');
    expect(ownFor(A, ['01234565', '0012345000065'])?.name).toBe('Galletas');
    expect(ownFor(A, [])).toBeNull();
  });

  it('offers a partial label to start from, and the lifter’s food once made', () => {
    const code = '7509999999973';
    expect(scan(A, [code])).toMatchObject({
      kind: 'partial',
      code,
      row: { name: 'Sabritas', kcal: 520, proteinG: null },
    });
    createFoodWithCode(A, { name: 'Sabritas', ...LABEL }, code);
    expect(scan(A, [code])).toMatchObject({ kind: 'found', food: { source: 'custom' } });
  });

  it('answers missing with the code to make a food under, and finds that food next time', () => {
    const code = '7501055300846';
    expect(scan(A, [code])).toEqual({ kind: 'missing', code });
    createFoodWithCode(A, { name: 'Leche', ...LABEL }, code);
    expect(scan(A, [code])).toMatchObject({ kind: 'found', food: { name: 'Leche' } });
  });
});

describe('linking codes', () => {
  it('gives a code to the newest food made from it', () => {
    const first = createFoodWithCode(A, { name: 'Pan viejo', ...LABEL }, CODE);
    const second = createCustomFood(A, { name: 'Pan nuevo', ...LABEL });
    linkBarcode(A, CODE, second.id);
    expect(ownFor(A, [CODE])?.id).toBe(second.id);
    expect(db.select().from(foodBarcodes).all()).toHaveLength(1);
    expect(foodCodesQuery(A, first.id).all()).toEqual([]);
    expect(foodCodesQuery(A, second.id).all()).toEqual([{ code: CODE }]);
  });

  it('lets one food carry several codes (one per size)', () => {
    const food = createFoodWithCode(A, { name: 'Leche', ...LABEL }, '7501055300846');
    linkBarcode(A, '75007614', food.id);
    expect(
      foodCodesQuery(A, food.id)
        .all()
        .map((r) => r.code),
    ).toEqual(['75007614', '7501055300846']);
  });

  it('drops a food’s codes with the food: the next scan finds the extract again', () => {
    const food = createFoodWithCode(A, { name: 'Mi pan', ...LABEL }, CODE);
    deleteCustomFood(food.id);
    expect(db.select().from(foodBarcodes).where(eq(foodBarcodes.userId, A)).all()).toEqual([]);
    expect(scan(A, [CODE])).toMatchObject({ food: { source: 'packaged' } });
  });
});
