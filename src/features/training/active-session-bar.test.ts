import { describe, expect, it } from 'vitest';

import {
  barRest,
  readSessionRecord,
  sessionClock,
  sessionLine,
  showsSessionBar,
} from './active-session-bar';
import type { ActiveRest } from './rest-state';

const START = 1_000_000;

const rest = (endsAt: number, workoutId = 'w1'): ActiveRest => ({
  workoutId,
  slotId: 's1',
  startedAt: START,
  endsAt,
  copy: {
    restingTitle: 'Rest',
    overTitle: 'Rest over',
    skipLabel: 'Skip',
    plus30Label: '+30 s',
    plus60Label: '+1 min',
  },
});

describe('showsSessionBar', () => {
  // The bar leads back to the session: on the session itself, and on the
  // summary that closes it, there is nowhere to lead.
  it('hides on the session and its summary, by the screen’s own route', () => {
    expect(showsSessionBar('training/workout/[id]')).toBe(false);
    expect(showsSessionBar('training/summary/[id]')).toBe(false);
  });

  it('shows everywhere else, a guide opened from the session included', () => {
    expect(showsSessionBar('index')).toBe(true);
    expect(showsSessionBar('docs/[id]')).toBe(true);
    expect(showsSessionBar('training/exercise/[id]')).toBe(true);
    expect(showsSessionBar('training/history')).toBe(true);
  });
});

describe('readSessionRecord', () => {
  it('reads the record the session screen writes', () => {
    const raw = JSON.stringify({
      workoutId: 'w1',
      startedAt: START,
      title: 'Training in progress',
    });
    expect(readSessionRecord(raw)).toMatchObject({ workoutId: 'w1', startedAt: START });
    const withDay = JSON.stringify({ workoutId: 'w1', startedAt: START, day: 'Upper A' });
    expect(readSessionRecord(withDay)?.day).toBe('Upper A');
  });

  // MMKV outlives builds: a record missing what the bar needs is no session.
  it('reads nothing from a missing, corrupt or partial record', () => {
    expect(readSessionRecord(undefined)).toBeNull();
    expect(readSessionRecord('{not json')).toBeNull();
    expect(readSessionRecord('null')).toBeNull();
    expect(readSessionRecord('"w1"')).toBeNull();
    expect(readSessionRecord(JSON.stringify({ workoutId: '', startedAt: START }))).toBeNull();
    expect(readSessionRecord(JSON.stringify({ workoutId: 'w1' }))).toBeNull();
    expect(readSessionRecord(JSON.stringify({ workoutId: 'w1', startedAt: 'x' }))).toBeNull();
  });
});

describe('sessionClock', () => {
  it('counts minutes and seconds, then hours past the hour', () => {
    expect(sessionClock(START, START)).toBe('0:00');
    expect(sessionClock(START, START + 65_400)).toBe('1:05');
    expect(sessionClock(START, START + 59 * 60_000 + 59_999)).toBe('59:59');
    expect(sessionClock(START, START + 3_600_000 + 5 * 60_000 + 7_000)).toBe('1:05:07');
  });

  // A clock that moved back (or a start written ahead of it) never reads negative.
  it('never reads below zero', () => {
    expect(sessionClock(START, START - 5_000)).toBe('0:00');
  });
});

describe('barRest', () => {
  it('counts what is left, rounded up as the docked timer counts it', () => {
    expect(barRest(rest(START + 80_000), 'w1', START)).toEqual({ over: false, time: '1:20' });
    expect(barRest(rest(START + 80_000), 'w1', START + 79_100)).toEqual({
      over: false,
      time: '0:01',
    });
  });

  it('turns over at zero and counts the overrun up', () => {
    expect(barRest(rest(START + 80_000), 'w1', START + 80_000)).toEqual({
      over: true,
      time: '0:00',
    });
    expect(barRest(rest(START + 80_000), 'w1', START + 92_000)).toEqual({
      over: true,
      time: '0:12',
    });
  });

  // A rest left from another session (an older build, a crash) is not this one's.
  it('reads no rest when none runs, or it belongs to another session', () => {
    expect(barRest(null, 'w1', START)).toBeNull();
    expect(barRest(rest(START + 80_000, 'w2'), 'w1', START)).toBeNull();
  });
});

describe('sessionLine', () => {
  const copy = { done: 'All planned sets done', fallback: 'Training in progress' };
  const next = {
    slotId: 's1',
    exerciseName: 'Bench press',
    setLabel: 'Set 3/4',
    targetLabel: '',
    weightLabel: '',
  };

  it('names the set up next, as the notification does', () => {
    expect(sessionLine({ next }, copy)).toBe('Bench press · Set 3/4');
    expect(sessionLine({ next: { ...next, setLabel: '' } }, copy)).toBe('Bench press');
  });

  it('says so once every planned set is done', () => {
    expect(sessionLine({ next: null }, copy)).toBe('All planned sets done');
  });

  // A record written before the next-set copy existed carries none.
  it('falls back to the session itself on an older record', () => {
    expect(sessionLine({}, copy)).toBe('Training in progress');
  });

  it('names the split first when the record carries it', () => {
    expect(sessionLine({ day: 'Upper A', next }, copy)).toBe('Upper A · Bench press · Set 3/4');
    expect(sessionLine({ day: 'Upper A', next: null }, copy)).toBe(
      'Upper A · All planned sets done',
    );
    expect(sessionLine({ day: 'Upper A' }, copy)).toBe('Upper A');
  });

  // A record from before the split was written, or one an older build half-wrote.
  it('reads the line without a split when there is none', () => {
    expect(sessionLine({ day: '', next }, copy)).toBe('Bench press · Set 3/4');
    expect(sessionLine({ day: 42 as unknown as string, next }, copy)).toBe('Bench press · Set 3/4');
  });
});
