import { describe, expect, it } from 'vitest';

import type { Announcement } from '@/features/announcements/data';
import { tipForDate, tipForDay } from '@/features/notifications/tips';
import { dayNumber } from '@/lib/date';

import {
  EVENING_HOUR,
  homeCards,
  usesDiary,
  type HomeCardInput,
  type SnoozableCard,
} from './carousel-cards';

const base: HomeCardInput = {
  announcements: [],
  hour: 10,
  loggedToday: false,
  localOnly: false,
  widgetAbsent: false,
  snoozed: new Set<SnoozableCard>(),
  phase: null,
  day: 0,
  usesDiary: true,
};

const kinds = (input: Partial<HomeCardInput>) =>
  homeCards({ ...base, ...input }).map((card) => card.kind);

const NEWS: Announcement = {
  id: 'beta-2',
  kind: 'info',
  titleKey: 'ann.seeMore',
  bodyKey: 'ann.dismiss',
};

describe("Home's carousel", () => {
  it('always carries the reading: two guides, a tip and the knowledge base', () => {
    expect(kinds({})).toEqual(['guide', 'guide', 'tip', 'guides']);
  });

  it('leads with what is news, then what is due, then the promos', () => {
    expect(
      kinds({
        announcements: [NEWS],
        hour: EVENING_HOUR,
        localOnly: true,
        widgetAbsent: true,
      }),
    ).toEqual(['announcement', 'calories', 'account', 'widget', 'guide', 'guide', 'tip', 'guides']);
  });

  // The Calories notification it replaces asked whatever the diary held.
  // Owner's call, 2026-12-01: someone who never logs food is not asked about it every evening.
  it('asks only a lifter who keeps the diary', () => {
    expect(kinds({ hour: 23, usesDiary: false })).not.toContain('calories');
    expect(kinds({ hour: 23, usesDiary: true })).toContain('calories');
  });

  it('counts a running phase, or food logged in the last two weeks, as keeping the diary', () => {
    const today = '2026-12-15';
    expect(usesDiary({ hasPhase: true, lastEntryDate: null, today })).toBe(true);
    expect(usesDiary({ hasPhase: false, lastEntryDate: null, today })).toBe(false);
    expect(usesDiary({ hasPhase: false, lastEntryDate: '2026-12-01', today })).toBe(true);
    expect(usesDiary({ hasPhase: false, lastEntryDate: '2026-11-30', today })).toBe(false);
  });

  it('asks for the day’s food only in the evening, and only while the diary is empty', () => {
    expect(kinds({ hour: EVENING_HOUR - 1 })).not.toContain('calories');
    expect(kinds({ hour: EVENING_HOUR })).toContain('calories');
    expect(kinds({ hour: 23 })).toContain('calories');
    expect(kinds({ hour: 23, loggedToday: true })).not.toContain('calories');
  });

  it('pitches an account to a device-only lifter alone', () => {
    expect(kinds({ localOnly: false })).not.toContain('account');
    expect(kinds({ localOnly: true })).toContain('account');
  });

  // Unknown (iOS, or a check still pending) is never "absent".
  it('pitches the widget only when it is known to be missing', () => {
    expect(kinds({ widgetAbsent: false })).not.toContain('widget');
    expect(kinds({ widgetAbsent: true })).toContain('widget');
  });

  it('leaves out a promo the lifter put away, and keeps the rest', () => {
    const snoozed = new Set<SnoozableCard>(['account', 'widget', 'guides']);
    expect(kinds({ localOnly: true, widgetAbsent: true, snoozed })).toEqual([
      'guide',
      'guide',
      'tip',
    ]);
  });

  it('picks the guides for the phase running', () => {
    const guides = homeCards({ ...base, phase: 'cut' }).flatMap((card) =>
      card.kind === 'guide' ? [card.docId] : [],
    );
    expect(guides).toEqual(['breaking-a-plateau', 'fat-loss-myths']);
  });

  it('gives every card its own key', () => {
    const cards = homeCards({
      ...base,
      announcements: [NEWS, { ...NEWS, id: 'beta-3' }],
      hour: 20,
      localOnly: true,
      widgetAbsent: true,
    });
    expect(new Set(cards.map((card) => card.id)).size).toBe(cards.length);
  });
});

describe('the day count', () => {
  it('moves on by one at each date, across months and years', () => {
    expect(dayNumber('1970-01-01')).toBe(0);
    expect(dayNumber('2026-12-01') + 1).toBe(dayNumber('2026-12-02'));
    expect(dayNumber('2026-12-31') + 1).toBe(dayNumber('2027-01-01'));
    expect(dayNumber('2028-02-28') + 2).toBe(dayNumber('2028-03-01'));
  });
});

describe('the tip of the day', () => {
  it('walks the whole pool, one tip a day, before one comes back', () => {
    const seen = new Set<string>();
    let day = dayNumber('2026-12-01');
    while (!seen.has(tipForDay('en', day).title)) seen.add(tipForDay('en', day++).title);
    expect(seen.size).toBeGreaterThanOrEqual(14);
  });

  // The card and the day's notification are one tip, in either language.
  it('is the tip the notification sends that day', () => {
    for (const date of ['2026-12-01', '2026-12-04', '2027-01-15']) {
      expect(tipForDay('en', dayNumber(date))).toEqual(tipForDate('en', date));
      expect(tipForDay('es', dayNumber(date))).toEqual(tipForDate('es', date));
    }
  });
});
