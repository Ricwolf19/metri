import { describe, expect, it } from 'vitest';

import { TIP_DAYS_AHEAD, TIP_WINDOW, tipForDate, tipMinuteFor, upcomingTips } from './tips';

const LOCALES = ['en', 'es'] as const;

/** `n` consecutive 'YYYY-MM-DD' keys from 2026-12-01. */
const days = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(2026, 11, 1 + i);
    const p = (v: number) => String(v).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  });

describe('tip of the day', () => {
  // A booked run must never say the same thing twice: each pool holds at least
  // a run's worth of tips, and consecutive days walk it.
  it.each(LOCALES)('never repeats a tip inside a booked run (%s)', (locale) => {
    for (const start of [0, 9, 23]) {
      const run = days(start + TIP_DAYS_AHEAD).slice(start);
      const titles = run.map((d) => tipForDate(locale, d).title);
      expect(new Set(titles).size).toBe(TIP_DAYS_AHEAD);
    }
  });

  it('walks both languages in step, so a day reads the same tip in either', () => {
    const run = days(80);
    const period = (locale: (typeof LOCALES)[number]) =>
      run.findIndex(
        (d, i) => i > 0 && tipForDate(locale, d).title === tipForDate(locale, run[0]).title,
      );
    expect(period('en')).toBeGreaterThanOrEqual(TIP_DAYS_AHEAD);
    expect(period('es')).toBe(period('en'));
  });

  it('carries a title and a body every day', () => {
    for (const locale of LOCALES) {
      for (const d of days(60)) {
        const tip = tipForDate(locale, d);
        expect(tip.title.length).toBeGreaterThan(0);
        expect(tip.body.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('tipMinuteFor', () => {
  it('lands inside the daytime window', () => {
    for (const d of days(400)) {
      const minute = tipMinuteFor(d);
      expect(Number.isInteger(minute)).toBe(true);
      expect(minute).toBeGreaterThanOrEqual(TIP_WINDOW.from);
      expect(minute).toBeLessThan(TIP_WINDOW.to);
    }
  });

  // Seeded by the date: a reconcile re-run must book the day at the same moment.
  it('gives a date the same moment every time', () => {
    expect(tipMinuteFor('2026-12-03')).toBe(tipMinuteFor('2026-12-03'));
  });

  it('moves from day to day across the whole window', () => {
    const minutes = days(60).map(tipMinuteFor);
    expect(new Set(minutes).size).toBeGreaterThan(50);
    const span = TIP_WINDOW.to - TIP_WINDOW.from;
    expect(Math.min(...minutes)).toBeLessThan(TIP_WINDOW.from + span / 4);
    expect(Math.max(...minutes)).toBeGreaterThan(TIP_WINDOW.to - span / 4);
  });
});

describe('upcomingTips', () => {
  const at = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d, 0, tipMinuteFor(key));
  };

  it('books one a day, each at its own moment', () => {
    const run = upcomingTips(new Date(2026, 11, 1, 0, 1));
    expect(run.map((t) => t.date)).toEqual(days(TIP_DAYS_AHEAD));
    for (const tip of run) expect(tip.at).toEqual(at(tip.date));
  });

  it("books today's only while its moment is still ahead", () => {
    const moment = at('2026-12-01');
    const before = upcomingTips(new Date(moment.getTime() - 60_000));
    expect(before[0].date).toBe('2026-12-01');
    const after = upcomingTips(new Date(moment.getTime() + 60_000));
    expect(after[0].date).toBe('2026-12-02');
    expect(after).toHaveLength(TIP_DAYS_AHEAD - 1);
  });

  // The same day booked again lands where it was: nothing doubles, nothing moves.
  it('gives a re-run the same moments', () => {
    const first = upcomingTips(new Date(2026, 11, 1, 8, 0));
    const later = upcomingTips(new Date(2026, 11, 1, 8, 30));
    expect(later.map((t) => t.at.getTime())).toEqual(first.map((t) => t.at.getTime()));
  });
});
