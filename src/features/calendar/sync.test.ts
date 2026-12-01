import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { programs, routines, userPrograms, workoutDays } from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

const mocks = vi.hoisted(() => ({
  state: null as unknown,
  /** Events the fake calendar holds, by id. */
  events: new Map<string, { title: string; startDate: Date; allDay?: boolean }>(),
  creates: 0,
  /** The 1-based create call that throws, or null. */
  failOn: null as number | null,
  captureError: vi.fn(),
}));

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('@/lib/telemetry', () => ({ captureError: mocks.captureError }));
vi.mock('@/lib/storage', () => ({
  settings: {
    getCalendarSync: () => true,
    getCalendarState: () => mocks.state,
    // Stored as JSON, the way MMKV keeps it.
    setCalendarState: (state: unknown) => {
      mocks.state = JSON.parse(JSON.stringify(state));
    },
  },
}));
vi.mock('@/i18n', () => ({
  resolveLocale: () => 'en',
  tFor: () => (key: string, vars?: Record<string, unknown>) =>
    vars ? `${key} ${JSON.stringify(vars)}` : key,
}));
vi.mock('expo-calendar', () => {
  const calendar = {
    id: 'cal-metri',
    createEvent: async (event: { title: string; startDate: Date; allDay?: boolean }) => {
      mocks.creates += 1;
      if (mocks.creates === mocks.failOn) throw new Error('provider refused');
      const id = `ev-${mocks.creates}`;
      mocks.events.set(id, event);
      return { id };
    },
  };
  return {
    EntityTypes: { EVENT: 'event' },
    CalendarAccessLevel: { OWNER: 'owner' },
    getCalendarPermissions: async () => ({ granted: true }),
    getCalendars: async () => [],
    createCalendar: async () => calendar,
    ExpoCalendar: {
      get: async (id: string) => {
        if (id !== calendar.id) throw new Error('no such calendar');
        return calendar;
      },
    },
    ExpoCalendarEvent: {
      get: async (id: string) => ({ delete: async () => void mocks.events.delete(id) }),
    },
  };
});

const { db } = await import('@/db/client');
const { syncTrainingCalendar } = await import('./sync');

const USER = 'u1';

/** "YYYY-MM-DD" of every event the calendar holds, sorted; "… HH:mm" for a timed one. */
const booked = () =>
  [...mocks.events.values()]
    .map(({ startDate: d, allDay }) => {
      const p = (n: number) => String(n).padStart(2, '0');
      // Android keeps an all-day event on its UTC midnight (`allDayBounds`).
      if (allDay) return d.toISOString().slice(0, 10);
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    })
    .sort();

// Monday 2026-11-16: the four weeks ahead hold eight Monday/Thursday sessions.
vi.useFakeTimers({ toFake: ['Date'] });
vi.setSystemTime(new Date(2026, 10, 16, 8, 0));
afterAll(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  for (const t of [userPrograms, workoutDays, routines, programs]) db.delete(t).run();
  db.insert(programs).values({ id: 'p', name: 'Plan', isCustom: true, userId: USER }).run();
  db.insert(routines)
    .values({ id: 'r', programId: 'p', name: '', orderIndex: 0, durationWeeks: 8 })
    .run();
  db.insert(workoutDays)
    .values([
      { id: 'a', routineId: 'r', name: 'A', orderIndex: 0, weekday: 2 },
      { id: 'b', routineId: 'r', name: 'B', orderIndex: 1, weekday: 5 },
    ])
    .run();
  db.insert(userPrograms)
    .values({ id: 'up', userId: USER, programId: 'p', currentRoutineId: 'r', currentWeek: 1 })
    .run();
  mocks.state = null;
  mocks.events.clear();
  mocks.creates = 0;
  mocks.failOn = null;
  mocks.captureError.mockClear();
});

describe('syncTrainingCalendar', () => {
  it('books the planned days as all-day events', async () => {
    await syncTrainingCalendar(USER);
    expect(booked()).toEqual([
      '2026-11-16',
      '2026-11-19',
      '2026-11-23',
      '2026-11-26',
      '2026-11-30',
      '2026-12-03',
      '2026-12-07',
      '2026-12-10',
    ]);
  });

  // Builds before 2026-12-01 booked each day at the training time. Their keys
  // name the minute, so none stands: every upcoming timed event is deleted and
  // its day written again all-day — replaced, never doubled.
  it('replaces the timed events an older build wrote, keeping the past ones', async () => {
    const timed = (date: string, d: number, title: string) => {
      const id = `old-${date}`;
      mocks.events.set(id, { title, startDate: new Date(2026, 10, d, 18) });
      return { id, key: `${date}|1080|${title}`, date };
    };
    mocks.state = {
      calendarId: 'cal-metri',
      events: [
        timed('2026-11-12', 12, 'calendar.eventTitle {"split":"B"}'),
        timed('2026-11-16', 16, 'calendar.eventTitle {"split":"A"}'),
        timed('2026-11-19', 19, 'calendar.eventTitle {"split":"B"}'),
      ],
    };

    await syncTrainingCalendar(USER);
    const days = booked();
    // Last week's stays as history; this week's two are all-day now, once each.
    expect(days).toContain('2026-11-12 18:00');
    expect(days.filter((d) => d.startsWith('2026-11-16'))).toEqual(['2026-11-16']);
    expect(days.filter((d) => d.startsWith('2026-11-19'))).toEqual(['2026-11-19']);
    expect(days).toHaveLength(9);

    // A second run finds its own keys and writes nothing.
    const created = mocks.creates;
    await syncTrainingCalendar(USER);
    expect(mocks.creates).toBe(created);
  });

  // The ids used to be stored only once every event was written: a throw halfway
  // forgot the ones already made, and the next run booked those days twice.
  it('records each event as it is written, so a failure halfway never doubles a day', async () => {
    mocks.failOn = 3;
    await syncTrainingCalendar(USER);
    expect(mocks.captureError).toHaveBeenCalledTimes(1);
    expect(mocks.events.size).toBe(2);

    mocks.failOn = null;
    await syncTrainingCalendar(USER);
    const days = booked();
    expect(days).toHaveLength(8);
    expect(new Set(days).size).toBe(8);
  });

  it('keeps what still stands and replaces only what moved', async () => {
    await syncTrainingCalendar(USER);
    const before = new Set(mocks.events.keys());
    db.update(workoutDays).set({ weekday: 6 }).where(eq(workoutDays.id, 'b')).run();

    await syncTrainingCalendar(USER);
    const days = booked();
    expect(days.filter((d) => d.startsWith('2026-11-19'))).toEqual([]);
    expect(days).toContain('2026-11-20');
    // The four Mondays survive untouched; only the moved split was rewritten.
    expect([...mocks.events.keys()].filter((id) => before.has(id))).toHaveLength(4);
    expect(days).toHaveLength(8);
  });
});
