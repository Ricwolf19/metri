import { describe, expect, it } from 'vitest';

import { SHARE } from '@/components/ui/share/palette';
import type { WeekAverage } from '@/features/body/weekly';
import { balanceFill } from '@/features/training/muscle-colors';
import type { MuscleBalance } from '@/features/training/muscle-load';
import type { TFunction } from '@/i18n';

import {
  liftShareable,
  liftShareModel,
  musclesShareable,
  musclesShareModel,
  weightShareable,
  weightShareModel,
} from './models';

// The card copy is the key plus its params: what the model asked for is what is asserted.
const t = ((key: string, params?: Record<string, unknown>) =>
  params ? `${key}:${JSON.stringify(params)}` : key) as unknown as TFunction;

const dayMonth = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;

const week = (index: number, avgKg: number | null, n = 4): WeekAverage => {
  const start = new Date(2026, 8, 7 + index * 7);
  const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
  return { index, weekStart: key, avgKg, n: avgKg == null ? 0 : n, confidence: 'ok' };
};

describe('the body weight card', () => {
  const weeks = [week(0, 84.2), week(1, 83.6), week(2, null), week(3, 82.9), week(4, 82.4, 3)];
  const base = {
    weeks,
    currentWeek: 4,
    weightDeltaKg: -0.5,
    phase: 'cut' as const,
    units: 'kg' as const,
    dayMonth,
    format: 'story' as const,
    t,
    style: 'comma-point' as const,
  };

  it('shows only CHANGES by default: what moved, never the weight', () => {
    const model = weightShareModel({ ...base, show: 'changes' });
    expect(model?.hero).toEqual({
      label: 'share.weight.since:{"date":"7/9"}',
      value: '−1.8',
      unit: 'kg',
      note: 'share.weight.vsLastWeek:{"change":"−0.5 kg"}',
    });
    expect(model?.subtitle).toBe('goal.phase.cut');
    expect(JSON.stringify(model)).not.toContain('82.4');
    expect(model?.metrics).toEqual([
      { label: 'share.weight.weeks', value: '4' },
      { label: 'share.weight.weighIns', value: '15' },
    ]);
  });

  it('prints the weekly average when FULL is picked, in the lifter’s unit', () => {
    const kg = weightShareModel({ ...base, show: 'full' });
    expect(kg?.hero).toMatchObject({ label: 'share.weight.thisWeek', value: '82.4', unit: 'kg' });
    expect(kg?.metrics[0]).toEqual({
      label: 'share.weight.since:{"date":"7/9"}',
      value: '−1.8 kg',
    });
    const lb = weightShareModel({ ...base, show: 'full', units: 'lb' });
    expect(lb?.hero).toMatchObject({ value: '181.7', unit: 'lb' });
  });

  it('draws the weeks with a gap where one has no weigh-in, dated under the line', () => {
    const model = weightShareModel({ ...base, show: 'changes' });
    expect(model?.points).toHaveLength(5);
    expect(model?.points[2]).toBeNull();
    expect(model?.points[0]).toBeGreaterThan(model?.points[4] ?? 1);
    expect(model?.axis).toEqual({ from: '7/9', to: '5/10' });
  });

  it('has nothing to post with fewer than two weekly averages', () => {
    expect(weightShareable({ weeks: [week(0, 84), week(1, null)], currentWeek: 1 })).toBe(false);
    expect(weightShareable({ weeks, currentWeek: 4 })).toBe(true);
    expect(weightShareModel({ ...base, weeks: [week(0, 84)], currentWeek: 0, show: 'full' })).toBe(
      null,
    );
  });
});

describe('the sets per muscle card', () => {
  const rows: MuscleBalance[] = [
    { head: 'chest', sets: 12, status: 'optimal' },
    { head: 'lats', sets: 0, status: 'untrained' },
    { head: 'quads', sets: 22.5, status: 'high' },
    { head: 'triceps', sets: 6, status: 'low' },
  ] as MuscleBalance[];
  const make = (format: 'story' | 'square' = 'story', r = rows) =>
    musclesShareModel({ rows: r, weekTitle: 'share.weekOf', format, t, style: 'comma-point' });

  it('lists the muscles trained, most sets first, each in its status’ fill', () => {
    const model = make();
    expect(model?.rows.map((r) => r.label)).toEqual([
      'muscle.quads',
      'muscle.chest',
      'muscle.triceps',
    ]);
    expect(model?.rows[0]).toMatchObject({
      value: '22.5',
      color: balanceFill({ brand: SHARE.brand }, 'high'),
    });
    // 22.5 sets on a 0–30 bar (half again past the target's top, `barShare`).
    expect(model?.rows[0].share).toBe(0.75);
  });

  it('leads with the muscles in the target range', () => {
    expect(make()?.hero).toEqual({
      label: 'share.muscles.onTarget',
      value: '1',
      unit: 'share.muscles.ofTrained:{"n":3}',
      note: 'share.muscles.range:{"min":10,"max":20}',
    });
  });

  it('counts the rest past what the format holds', () => {
    const many = Array.from({ length: 13 }, (_, i) => ({
      head: `head${i}`,
      sets: 13 - i,
      status: 'optimal',
    })) as unknown as MuscleBalance[];
    expect(make('square', many)?.rows).toHaveLength(10);
    expect(make('square', many)?.more).toBe('share.more:{"n":3}');
    expect(make('story', many)?.more).toBeUndefined();
  });

  it('has nothing to post before a set is logged', () => {
    const none = rows.map((r) => ({ ...r, sets: 0 }));
    expect(musclesShareable(none)).toBe(false);
    expect(make('story', none)).toBeNull();
  });
});

describe("a lift's estimated max card", () => {
  const day = (d: number) => new Date(2026, 9, d).getTime();
  const points = [
    { at: day(1), e1rmKg: 100 },
    { at: day(5), e1rmKg: null },
    { at: day(8), e1rmKg: 102.3 },
    { at: day(12), e1rmKg: 107.4 },
  ];
  const make = (unit: 'kg' | 'lb' = 'kg') =>
    liftShareModel({
      name: 'Bench Press',
      points,
      unit,
      dayMonth,
      format: 'story',
      t,
      style: 'comma-point',
    });

  it('leads with the latest estimate and its change since the first', () => {
    const model = make();
    expect(model?.title).toBe('Bench Press');
    expect(model?.hero).toEqual({
      label: 'share.lift.latest',
      value: '107.5',
      unit: 'kg',
      note: 'share.lift.since:{"change":"+7.5 kg","date":"1/10"}',
    });
    expect(model?.metrics).toEqual([
      { label: 'share.lift.best', value: '107.5 kg' },
      { label: 'share.lift.change', value: '+8%' },
      { label: 'share.lift.sessions', value: '3' },
    ]);
  });

  it('leaves out a session with no estimate rather than breaking the line', () => {
    expect(make()?.points).toHaveLength(3);
    expect(make()?.points.every((p) => p != null)).toBe(true);
  });

  it("writes the gym's unit", () => {
    expect(make('lb')?.hero).toMatchObject({ value: '237', unit: 'lb' });
  });

  it('has nothing to post with fewer than two estimates', () => {
    expect(liftShareable(points.slice(0, 2))).toBe(false);
    expect(liftShareable(points)).toBe(true);
  });
});
