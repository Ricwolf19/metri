import { beforeEach, describe, expect, it, vi } from 'vitest';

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
  ensureNotificationPermission: async () => true,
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
}));

const { en } = await import('@/i18n/en');
const { syncNotificationEvents } = await import('./policies');

const WEIGH = en['notif.weighTitle'];

beforeEach(() => {
  mocks.masterOn = true;
  mocks.configs.clear();
  mocks.ids.clear();
  mocks.cleared = [];
  mocks.cancelled = [];
  mocks.next = 0;
  mocks.weekly = [];
  mocks.daily = [];
  // Only the event under test speaks.
  mocks.configs.set('metri-tips', { enabled: false });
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
