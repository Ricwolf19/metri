import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { syncDeletions, waterLogs } from '@/db/schema';
import { hydration } from '@/features/calculators/math';
import { createTestDb } from '@/test/sqlite';

import {
  DEFAULT_WATER_TARGET_ML,
  litres,
  MAX_WATER_ML,
  parseWaterMl,
  totalMl,
  waterTarget,
} from './water';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const repo = await import('./water.repo');

const U = 'u-1';

describe('waterTarget', () => {
  it('is the kept hydration run, re-read from its inputs rather than its rendered value', () => {
    const target = waterTarget({
      kept: { weight: 90, activity: 'active' },
      weightKg: 70,
      activity: 'sedentary',
    });
    expect(target).toEqual({ ml: hydration(90, 'active').ml, source: 'calculator' });
  });

  it("estimates from the lifter's weight with the calculator's formula, moderate by default", () => {
    expect(waterTarget({ kept: null, weightKg: 80, activity: 'light' })).toEqual({
      ml: hydration(80, 'light').ml,
      source: 'estimate',
    });
    expect(waterTarget({ kept: null, weightKg: 80, activity: null }).ml).toBe(
      hydration(80, 'moderate').ml,
    );
  });

  it('falls through a kept run whose inputs do not read', () => {
    const target = waterTarget({
      kept: { weight: 'x', activity: 'flying' },
      weightKg: 60,
      activity: null,
    });
    expect(target.source).toBe('estimate');
  });

  it('is eight glasses with nothing to go on', () => {
    expect(waterTarget({ kept: null, weightKg: null, activity: null })).toEqual({
      ml: DEFAULT_WATER_TARGET_ML,
      source: 'default',
    });
  });
});

describe('water amounts', () => {
  it.each<[string, number | null]>([
    ['250', 250],
    [' 330 ', 330],
    ['412,6', 413],
    ['0', null],
    ['-250', null],
    ['abc', null],
    ['', null],
    [String(MAX_WATER_ML + 1), null],
  ])('reads %j as %j', (raw, ml) => {
    expect(parseWaterMl(raw)).toBe(ml);
  });

  it('sums the drinks and writes litres to the hundredth', () => {
    expect(totalMl([{ ml: 250 }, { ml: 500 }, { ml: 330 }])).toBe(1080);
    expect(litres(1080)).toBe(1.08);
    expect(litres(2450)).toBe(2.45);
    expect(litres(0)).toBe(0);
  });
});

describe('water repo', () => {
  beforeEach(() => {
    db.delete(waterLogs).run();
    db.delete(syncDeletions).run();
  });

  it("lists one day's drinks, newest first", () => {
    const first = repo.addWater(U, '2026-12-01', 250);
    const second = repo.addWater(U, '2026-12-01', 500);
    db.update(waterLogs)
      .set({ createdAt: new Date(2026, 11, 1, 8) })
      .where(eq(waterLogs.id, first.id))
      .run();
    db.update(waterLogs)
      .set({ createdAt: new Date(2026, 11, 1, 9) })
      .where(eq(waterLogs.id, second.id))
      .run();
    repo.addWater(U, '2026-11-30', 750);
    repo.addWater('someone-else', '2026-12-01', 1000);

    expect(
      repo
        .dayWaterQuery(U, '2026-12-01')
        .all()
        .map((d) => d.ml),
    ).toEqual([500, 250]);
  });

  it('stores whole millilitres', () => {
    expect(repo.addWater(U, '2026-12-01', 412.6).ml).toBe(413);
  });

  it('reads a span of days, both ends in', () => {
    for (const date of ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']) {
      repo.addWater(U, date, 250);
    }
    const days = repo.waterBetweenQuery(U, '2026-11-30', '2026-12-01').all();
    expect(days.map((d) => d.date)).toEqual(['2026-11-30', '2026-12-01']);
  });

  it('tombstones a removed drink for sync', () => {
    const row = repo.addWater(U, '2026-12-01', 250);
    repo.deleteWater(row.id);
    expect(repo.dayWaterQuery(U, '2026-12-01').all()).toEqual([]);
    expect(db.select().from(syncDeletions).all()).toMatchObject([
      { tableName: 'water_logs', rowId: row.id },
    ]);
  });
});
