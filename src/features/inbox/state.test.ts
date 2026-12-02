import { describe, expect, it } from 'vitest';

import type { StartTask } from './start';
import {
  CACHE_VERSION,
  dismissedMessages,
  inboxList,
  isRefreshDue,
  keepIds,
  parseCache,
  serializeCache,
  unreadCount,
  unreadMessages,
  withFirstDates,
  withIds,
  withoutIds,
} from './state';
import type { InboxMessage } from './types';

const note = (id: string, date: string, rule: InboxMessage['rule'] = 'roadmap') =>
  ({ id, date, rule }) as InboxMessage;

describe('withFirstDates', () => {
  it('keeps the day a note first appeared, so it never climbs back to the top', () => {
    const before = [note('weigh-in:w', '2026-11-30', 'weigh-in')];
    const now = [note('weigh-in:w', '2026-12-02', 'weigh-in'), note('roadmap', '2026-12-02')];
    expect(withFirstDates(before, now).map((m) => m.date)).toEqual(['2026-11-30', '2026-12-02']);
  });
});

describe('inboxList', () => {
  it("lists the notes not dismissed, newest first, a day's in rule order", () => {
    const listed = inboxList(
      [
        note('roadmap', '2026-12-02'),
        note('kcal', '2026-12-02', 'kcal-off'),
        note('old', '2026-11-30', 'not-training'),
        note('train', '2026-12-02', 'not-training'),
        note('gone', '2026-12-02', 'weigh-in'),
      ],
      new Set(['gone']),
    );
    expect(listed.map((m) => m.id)).toEqual(['train', 'kcal', 'roadmap', 'old']);
  });

  it('lists the dismissed ones apart, in the same order, to be restored', () => {
    const messages = [
      note('roadmap', '2026-12-02'),
      note('old', '2026-11-30', 'not-training'),
      note('train', '2026-12-02', 'not-training'),
    ];
    const dismissed = new Set(['roadmap', 'old', 'no-longer-computed']);
    expect(dismissedMessages(messages, dismissed).map((m) => m.id)).toEqual(['roadmap', 'old']);
  });
});

describe('unread', () => {
  const messages = [note('a', '2026-12-02'), note('b', '2026-12-02'), note('c', '2026-12-02')];

  it('counts the notes neither read nor dismissed, plus the news not seen', () => {
    const read = new Set(['a']);
    const dismissed = new Set(['b']);
    expect(unreadMessages(messages, read, dismissed).map((m) => m.id)).toEqual(['c']);
    expect(
      unreadCount({
        messages,
        tasks: [],
        read,
        dismissed,
        news: [{ id: 'n1' }, { id: 'n2' }],
        seen: new Set(['n2']),
      }),
    ).toBe(2);
  });

  // A step counts while it is neither done nor read: reading it only stops the badge.
  it('counts the first steps left to do and not read yet', () => {
    const tasks: StartTask[] = [
      { step: 'profile', done: true },
      { step: 'program', done: false },
      { step: 'workout', done: false },
      { step: 'weigh-in', done: false },
    ];
    expect(
      unreadCount({
        messages: [],
        tasks,
        read: new Set(['start:workout', 'start:profile']),
        dismissed: new Set(['start:weigh-in']),
        news: [],
        seen: new Set(),
      }),
    ).toBe(1);
  });

  it('is zero once everything is marked', () => {
    expect(
      unreadCount({
        messages,
        tasks: [],
        read: new Set(['a', 'b', 'c']),
        dismissed: new Set(),
        news: [{ id: 'n1' }],
        seen: new Set(['n1']),
      }),
    ).toBe(0);
  });
});

describe('the marks stay small', () => {
  it('keeps every id still computed and only the newest of the rest', () => {
    const ids = ['old-1', 'live', 'old-2', 'old-3'];
    expect(keepIds(ids, new Set(['live']), 2)).toEqual(['live', 'old-2', 'old-3']);
    expect(keepIds(ids, new Set(), 0)).toEqual([]);
  });

  it('appends a mark once', () => {
    expect(withIds(['a', 'b'], ['b', 'c', 'c'])).toEqual(['a', 'b', 'c']);
  });

  it('takes a mark back, the others kept in their order', () => {
    expect(withoutIds(['a', 'b', 'c'], ['b', 'x'])).toEqual(['a', 'c']);
    expect(withoutIds(['a'], [])).toEqual(['a']);
  });
});

describe('the cached notes', () => {
  const cache = {
    userId: 'u1',
    day: '2026-12-02',
    messages: [note('roadmap', '2026-12-02')],
    tasks: [{ step: 'profile', done: true }] satisfies StartTask[],
  };

  it('round-trips', () => {
    expect(parseCache(JSON.parse(serializeCache(cache)))).toEqual(cache);
  });

  it("drops another version's cache, or one that is not a cache", () => {
    expect(parseCache({ ...cache, v: CACHE_VERSION + 1 })).toBeNull();
    expect(parseCache({ v: CACHE_VERSION, userId: 'u1', day: '2026-12-02' })).toBeNull();
    expect(parseCache('nope')).toBeNull();
    expect(parseCache(null)).toBeNull();
  });

  it('drops a note it cannot read, a rule named constructor included', () => {
    const stored = {
      v: CACHE_VERSION,
      userId: 'u1',
      day: '2026-12-02',
      messages: [
        note('roadmap', '2026-12-02'),
        { id: 'x', date: '2026-12-02', rule: 'constructor' },
        { id: 'y', date: 'yesterday', rule: 'quiz' },
        { id: 3, date: '2026-12-02', rule: 'quiz' },
        'junk',
      ],
    };
    expect(parseCache(stored)?.messages.map((m) => m.id)).toEqual(['roadmap']);
  });

  it('drops a step it cannot read, and reads no steps as none', () => {
    const stored = {
      v: CACHE_VERSION,
      userId: 'u1',
      day: '2026-12-02',
      messages: [],
      tasks: [
        { step: 'food', done: false },
        { step: 'toString', done: true },
        { step: 'photo', done: 'yes' },
        null,
      ],
    };
    expect(parseCache(stored)?.tasks).toEqual([{ step: 'food', done: false }]);
    expect(parseCache({ ...stored, tasks: undefined })?.tasks).toEqual([]);
  });

  it('is due again on a new day or for another lifter', () => {
    expect(isRefreshDue(null, 'u1', '2026-12-02')).toBe(true);
    expect(isRefreshDue(cache, 'u1', '2026-12-02')).toBe(false);
    expect(isRefreshDue(cache, 'u1', '2026-12-03')).toBe(true);
    expect(isRefreshDue(cache, 'u2', '2026-12-02')).toBe(true);
  });
});
