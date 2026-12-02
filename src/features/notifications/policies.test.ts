import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EventConfig } from './events';

const mocks = vi.hoisted(() => ({
  masterOn: true,
  configs: new Map<string, unknown>(),
  ids: new Map<string, string[]>(),
  cleared: [] as string[],
  cancelled: [] as string[],
  next: 0,
  weekly: [] as { weekday: number; hour: number; minute: number; title: string }[],
  daily: [] as { hour: number; minute: number; title: string }[],
  monthly: [] as { day: number; hour: number; minute: number; title: string }[],
  once: [] as { at: Date; title: string; event?: string }[],
  /** The 1-based one-shot that throws (the OS refusing past its cap), or null. */
  failOnce: null as number | null,
  /** The 1-based monthly trigger that throws, or null. */
  failMonthly: null as number | null,
  /** How many times a reconcile asked the OS for the permission. */
  prompts: 0,
}));

vi.mock('@/i18n', () => ({ resolveLocale: () => 'en' }));
vi.mock('@/lib/storage', () => ({
  settings: {
    getNotificationsEnabled: () => mocks.masterOn,
    getEventConfig: (id: string, defaults: EventConfig) => ({
      ...defaults,
      ...(mocks.configs.get(id) as object),
    }),
    getEventIds: (id: string) => mocks.ids.get(id) ?? [],
    setEventIds: (id: string, ids: string[]) => mocks.ids.set(id, ids),
    clearEvent: (id: string) => {
      mocks.cleared.push(id);
      mocks.configs.delete(id);
      mocks.ids.delete(id);
    },
  },
}));
vi.mock('./service', () => ({
  cancelNotifications: async (ids: string[]) => {
    mocks.cancelled.push(...ids);
  },
  ensureNotificationPermission: async () => {
    mocks.prompts += 1;
    return true;
  },
  hasNotificationPermission: async () => true,
  scheduleDaily: async (_kind: string, hour: number, minute: number, c: { title: string }) => {
    mocks.daily.push({ hour, minute, title: c.title });
    return `os-${++mocks.next}`;
  },
  scheduleWeekly: async (
    _kind: string,
    weekday: number,
    hour: number,
    minute: number,
    c: { title: string },
  ) => {
    mocks.weekly.push({ weekday, hour, minute, title: c.title });
    return `os-${++mocks.next}`;
  },
  scheduleMonthly: async (
    _kind: string,
    day: number,
    hour: number,
    minute: number,
    c: { title: string },
  ) => {
    if (mocks.monthly.length + 1 === mocks.failMonthly) throw new Error('too many pending');
    mocks.monthly.push({ day, hour, minute, title: c.title });
    return `os-${++mocks.next}`;
  },
  scheduleOnce: async (
    _kind: string,
    at: Date,
    c: { title: string; data?: { event?: string } },
  ) => {
    if (mocks.once.length + 1 === mocks.failOnce) throw new Error('too many pending');
    mocks.once.push({ at, title: c.title, event: c.data?.event });
    return `os-${++mocks.next}`;
  },
}));

const { en } = await import('@/i18n/en');
const { syncNotificationEvents, topUpNotificationEvents } = await import('./policies');
const { TIP_DAYS_AHEAD, TIP_WINDOW, tipForDate } = await import('./tips');

const { NOTIFICATION_EVENTS } = await import('./events');

const WEIGH = en['notif.weighTitle'];
const MEASURE = en['notif.measureTitle'];

beforeEach(() => {
  mocks.masterOn = true;
  mocks.configs.clear();
  mocks.ids.clear();
  mocks.cleared = [];
  mocks.cancelled = [];
  mocks.next = 0;
  mocks.weekly = [];
  mocks.daily = [];
  mocks.monthly = [];
  mocks.once = [];
  mocks.failOnce = null;
  mocks.failMonthly = null;
  mocks.prompts = 0;
  // Only the event under test speaks.
  mocks.configs.set('metri-tips', { enabled: false });
  mocks.configs.set('measurements', { enabled: false });
});

describe('retired events', () => {
  // The OS keeps firing what an older build scheduled until someone cancels it.
  it('cancels what the training time, the check-in and the calorie nudge left scheduled', async () => {
    mocks.ids.set('training-time', ['t1', 't2']);
    mocks.ids.set('session-checkin', ['c1', 'c-once']);
    mocks.ids.set('calories', ['k1']);
    mocks.configs.set('training-time', { enabled: true });

    await syncNotificationEvents();

    expect(mocks.cancelled).toEqual(expect.arrayContaining(['t1', 't2', 'c1', 'c-once', 'k1']));
    expect(mocks.cleared).toEqual(
      expect.arrayContaining(['daily-checkin', 'training-time', 'session-checkin', 'calories']),
    );
    expect(mocks.configs.has('training-time')).toBe(false);
  });
});

describe('weigh-in', () => {
  it('lands on each of its weekdays at its time', async () => {
    mocks.configs.set('weigh-in', { weekdays: [2, 5], hour: 7, minute: 30 });
    await syncNotificationEvents();
    expect(mocks.weekly).toEqual([
      { weekday: 2, hour: 7, minute: 30, title: WEIGH },
      { weekday: 5, hour: 7, minute: 30, title: WEIGH },
    ]);
    expect(mocks.ids.get('weigh-in')).toEqual(['os-1', 'os-2']);
  });

  it('collapses every day at one time into a single daily trigger', async () => {
    mocks.configs.set('weigh-in', { weekdays: [1, 2, 3, 4, 5, 6, 7], hour: 6, minute: 0 });
    await syncNotificationEvents();
    expect(mocks.weekly).toEqual([]);
    expect(mocks.daily).toEqual([{ hour: 6, minute: 0, title: WEIGH }]);
  });

  it('replaces what it scheduled before rather than adding to it', async () => {
    mocks.ids.set('weigh-in', ['old-1', 'old-2']);
    await syncNotificationEvents();
    expect(mocks.cancelled).toEqual(expect.arrayContaining(['old-1', 'old-2']));
    expect(mocks.ids.get('weigh-in')).not.toContain('old-1');
  });

  it('schedules nothing with the master switch off, and still cancels', async () => {
    mocks.masterOn = false;
    mocks.ids.set('weigh-in', ['old-1']);
    await syncNotificationEvents();
    expect(mocks.weekly).toEqual([]);
    expect(mocks.cancelled).toContain('old-1');
    expect(mocks.ids.get('weigh-in')).toEqual([]);
  });
});

describe('weigh-in default', () => {
  // Three weigh-ins a week is what the weekly average needs to be judged.
  it('lands Monday, Wednesday and Friday at 07:30 until the lifter picks', async () => {
    await syncNotificationEvents();
    expect(mocks.weekly).toEqual([
      { weekday: 2, hour: 7, minute: 30, title: WEIGH },
      { weekday: 4, hour: 7, minute: 30, title: WEIGH },
      { weekday: 6, hour: 7, minute: 30, title: WEIGH },
    ]);
  });
});

describe('body measurements', () => {
  beforeEach(() => {
    mocks.configs.set('measurements', {});
    mocks.configs.set('weigh-in', { enabled: false });
  });

  it('is on by default, once a month on the 1st at 07:30', async () => {
    expect(NOTIFICATION_EVENTS.find((e) => e.id === 'measurements')?.defaults).toMatchObject({
      enabled: true,
      monthDay: 1,
      hour: 7,
      minute: 30,
    });
    await syncNotificationEvents();
    expect(mocks.monthly).toEqual([{ day: 1, hour: 7, minute: 30, title: MEASURE }]);
    expect(mocks.weekly).toEqual([]);
    expect(mocks.ids.get('measurements')).toEqual(['os-1']);
  });

  it('lands on the day and time picked, clamped to a day every month has', async () => {
    mocks.configs.set('measurements', { monthDay: 31, hour: 20, minute: 15 });
    await syncNotificationEvents();
    expect(mocks.monthly).toEqual([{ day: 28, hour: 20, minute: 15, title: MEASURE }]);
  });

  it('lands up to four times a month, one trigger per day', async () => {
    mocks.configs.set('measurements', { monthDay: 1, timesPerMonth: 4, hour: 7, minute: 30 });
    await syncNotificationEvents();
    expect(mocks.monthly.map((m) => m.day)).toEqual([1, 8, 15, 22]);
    expect(mocks.ids.get('measurements')).toHaveLength(4);
  });

  // A config saved before the count existed reads as once; its single trigger must go.
  it('replaces the one trigger an earlier build left with one per day', async () => {
    mocks.ids.set('measurements', ['old-m']);
    mocks.configs.set('measurements', { monthDay: 5, timesPerMonth: 2 });
    await syncNotificationEvents();
    expect(mocks.cancelled).toContain('old-m');
    expect(mocks.monthly.map((m) => m.day)).toEqual([5, 19]);
    expect(mocks.ids.get('measurements')).toEqual(['os-1', 'os-2']);
  });

  it('keeps the triggers the OS took when a later one is refused', async () => {
    mocks.configs.set('measurements', { timesPerMonth: 4 });
    mocks.failMonthly = 3;
    await expect(syncNotificationEvents()).rejects.toThrow('too many pending');
    expect(mocks.ids.get('measurements')).toEqual(['os-1', 'os-2']);
  });

  it('schedules nothing when switched off, and cancels what it had', async () => {
    mocks.configs.set('measurements', { enabled: false });
    mocks.ids.set('measurements', ['old-m']);
    await syncNotificationEvents();
    expect(mocks.monthly).toEqual([]);
    expect(mocks.cancelled).toContain('old-m');
  });
});

describe('daily tip', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 06:00: today's moment is still ahead, wherever the window put it.
    vi.setSystemTime(new Date(2026, 11, 1, 6, 0));
    mocks.configs.set('metri-tips', { enabled: true });
    mocks.configs.set('weigh-in', { enabled: false });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('books one tip a day, each inside the daytime window, today first', async () => {
    await syncNotificationEvents();
    expect(mocks.once).toHaveLength(TIP_DAYS_AHEAD);
    expect(mocks.weekly).toEqual([]);
    const dates = mocks.once.map(({ at }) => at.getDate());
    expect(dates).toEqual(Array.from({ length: TIP_DAYS_AHEAD }, (_, i) => 1 + i));
    for (const { at } of mocks.once) {
      const minute = at.getHours() * 60 + at.getMinutes();
      expect(minute).toBeGreaterThanOrEqual(TIP_WINDOW.from);
      expect(minute).toBeLessThan(TIP_WINDOW.to);
    }
    expect(mocks.once[0]).toMatchObject({
      title: tipForDate('en', '2026-12-01').title,
      event: 'metri-tips',
    });
    expect(mocks.ids.get('metri-tips')).toHaveLength(TIP_DAYS_AHEAD);
  });

  // Every edit and every boot reconciles: the days must land where they were.
  it('books the same moments again on a re-run, replacing the first run', async () => {
    await syncNotificationEvents();
    const first = mocks.once.map(({ at }) => at.getTime());
    const firstIds = mocks.ids.get('metri-tips')!;
    mocks.once = [];
    await syncNotificationEvents();
    expect(mocks.once.map(({ at }) => at.getTime())).toEqual(first);
    expect(mocks.cancelled).toEqual(expect.arrayContaining(firstIds));
  });

  // The run is booked from launch: a process that outlived it stopped the tips
  // for good, while the lifter kept opening the app.
  it('books the run on at the first return of a new day, without asking again', async () => {
    await syncNotificationEvents();
    expect(mocks.prompts).toBe(1);
    mocks.once = [];

    await topUpNotificationEvents();
    expect(mocks.once).toEqual([]);

    vi.setSystemTime(new Date(2026, 11, 2, 6, 0));
    await topUpNotificationEvents();
    expect(mocks.once).toHaveLength(TIP_DAYS_AHEAD);
    expect(mocks.once[TIP_DAYS_AHEAD - 1].at.getDate()).toBe(15);
    expect(mocks.prompts).toBe(1);

    mocks.once = [];
    await topUpNotificationEvents();
    expect(mocks.once).toEqual([]);
  });

  it('keeps the ids the OS took when a later one is refused', async () => {
    mocks.failOnce = 4;
    await expect(syncNotificationEvents()).rejects.toThrow('too many pending');
    expect(mocks.ids.get('metri-tips')).toEqual(['os-1', 'os-2', 'os-3']);
  });
});
