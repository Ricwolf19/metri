import { beforeEach, describe, expect, it, vi } from 'vitest';

import { bodyMeasurements, bodyMetrics } from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));

const { db } = await import('@/db/client');
const { lastTapeQuery, lastWeighInQuery } = await import('./due.repo');

const U = 'u-1';
let n = 0;
const id = () => `row-${++n}`;

const metric = (date: string, weightKg: number | null, userId = U) =>
  db.insert(bodyMetrics).values({ id: id(), userId, date, weightKg, bodyFatPct: 18 }).run();
const tape = (date: string, site = 'waist', userId = U) =>
  db.insert(bodyMeasurements).values({ id: id(), userId, date, site, valueCm: 80 }).run();

describe('the last readings', () => {
  beforeEach(() => {
    db.delete(bodyMetrics).run();
    db.delete(bodyMeasurements).run();
  });

  // A body-fat reading alone is no weigh-in.
  it('takes the newest day that carries a weight', () => {
    metric('2026-11-30', 80);
    metric('2026-12-02', null);
    metric('2026-11-20', 81);
    metric('2026-12-03', 79, 'someone-else');
    expect(lastWeighInQuery(U).all()).toEqual([{ date: '2026-11-30', weightKg: 80 }]);
  });

  it('takes the newest day with any tape site', () => {
    tape('2026-11-02', 'waist');
    tape('2026-11-09', 'hips');
    tape('2026-11-10', 'waist', 'someone-else');
    expect(lastTapeQuery(U).all()).toEqual([{ date: '2026-11-09' }]);
  });

  it('answers nothing before the first reading', () => {
    expect(lastWeighInQuery(U).all()).toEqual([]);
    expect(lastTapeQuery(U).all()).toEqual([]);
  });
});
