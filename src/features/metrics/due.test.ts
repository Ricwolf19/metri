import { describe, expect, it } from 'vitest';

import {
  checkInSchedule,
  dueStatus,
  owedItems,
  settlingFlow,
  weighInSchedule,
  type DueItem,
  type DueSchedule,
  type DueStatus,
} from './due';

// The weigh-in reminder's defaults: Monday, Wednesday and Friday (expo-numbered).
const MWF: DueSchedule = { every: 'week', weekdays: [2, 4, 6] };
// 2026-11-30 is a Monday, 2026-12-03 a Thursday.
const MON = '2026-11-30';
const TUE = '2026-12-01';
const WED = '2026-12-02';
const THU = '2026-12-03';
const FRI = '2026-12-04';

describe('dueStatus', () => {
  it('is due on a day asked for, from its first minute, until a reading lands', () => {
    expect(dueStatus(MWF, MON, WED)).toEqual({ state: 'due', last: MON, since: WED, next: FRI });
    expect(dueStatus(MWF, WED, WED).state).toBe('ok');
  });

  it('is settled between the days asked for', () => {
    expect(dueStatus(MWF, WED, THU)).toEqual({ state: 'ok', last: WED, since: null, next: FRI });
  });

  // Since when: the first day asked for after the last reading, however many passed.
  it('is overdue from the first day missed', () => {
    expect(dueStatus(MWF, MON, THU)).toEqual({
      state: 'overdue',
      last: MON,
      since: WED,
      next: FRI,
    });
    expect(dueStatus(MWF, '2026-11-27', THU).since).toBe(MON);
  });

  // A Tuesday reading answers nothing asked before it, and Wednesday still asks.
  it('takes a reading on any day as settling the days asked for up to it', () => {
    expect(dueStatus(MWF, TUE, TUE).state).toBe('ok');
    expect(dueStatus(MWF, TUE, WED).state).toBe('due');
    expect(dueStatus(MWF, THU, FRI).state).toBe('due');
  });

  it('owes the first reading now when there has never been one', () => {
    expect(dueStatus(MWF, null, TUE)).toEqual({ state: 'due', last: null, since: null, next: WED });
  });

  it('asks nothing with no schedule, or a schedule with no days', () => {
    expect(dueStatus(null, null, THU).state).toBe('off');
    expect(dueStatus({ every: 'week', weekdays: [] }, MON, THU).state).toBe('off');
  });

  it('reads a monthly schedule by the day of the month', () => {
    const monthly: DueSchedule = { every: 'month', days: [1, 15] };
    expect(dueStatus(monthly, '2026-11-15', TUE)).toMatchObject({ state: 'due', since: TUE });
    expect(dueStatus(monthly, '2026-11-14', THU)).toMatchObject({
      state: 'overdue',
      since: '2026-11-15',
      next: '2026-12-15',
    });
    expect(dueStatus(monthly, TUE, THU)).toMatchObject({ state: 'ok', next: '2026-12-15' });
  });

  // A phase's check-in day counts from the phase's start, not from a tape read before it.
  it('never counts a day asked for before the schedule began', () => {
    const phase: DueSchedule = { every: 'week', weekdays: [2], from: WED };
    expect(dueStatus(phase, '2026-10-01', THU)).toMatchObject({ state: 'ok', next: '2026-12-07' });
    expect(dueStatus(phase, '2026-10-01', '2026-12-07').state).toBe('due');
  });

  it('finds the next day asked for across a month and a year', () => {
    const monthly: DueSchedule = { every: 'month', days: [1] };
    expect(dueStatus(monthly, '2026-12-01', '2026-12-20').next).toBe('2027-01-01');
  });
});

describe('the schedules', () => {
  it('follow the weigh-in reminder, and ask nothing while it is off', () => {
    expect(weighInSchedule({ enabled: true, weekdays: [6, 2, 2, 9, 1.5] })).toEqual({
      every: 'week',
      weekdays: [6, 2],
    });
    expect(weighInSchedule({ enabled: false, weekdays: [2] })).toBeNull();
  });

  it("take a running phase's check-in day, else the tape reminder's days", () => {
    const measurements = { enabled: true, monthDay: 1, timesPerMonth: 2 };
    expect(checkInSchedule({ phase: { checkinWeekday: 2, startDate: TUE }, measurements })).toEqual(
      { every: 'week', weekdays: [2], from: TUE },
    );
    expect(checkInSchedule({ phase: null, measurements })).toEqual({
      every: 'month',
      days: [1, 15],
    });
    expect(
      checkInSchedule({ phase: null, measurements: { ...measurements, enabled: false } }),
    ).toBeNull();
  });
});

describe("Home's banner", () => {
  const status = (state: DueStatus['state']): DueStatus => ({
    state,
    last: null,
    since: null,
    next: null,
  });
  const item = (kind: DueItem['kind'], state: DueStatus['state']): DueItem => ({
    kind,
    status: status(state),
  });

  it('lists only what is owed', () => {
    const items = [item('weighIn', 'ok'), item('checkIn', 'overdue')];
    expect(owedItems(items).map((i) => i.kind)).toEqual(['checkIn']);
    expect(owedItems([item('weighIn', 'off'), item('checkIn', 'ok')])).toEqual([]);
  });

  // The check-in takes the scale too: one sitting settles both.
  it('opens the check-in whenever one is owed, else the quick weigh-in', () => {
    expect(settlingFlow([item('weighIn', 'due'), item('checkIn', 'due')])).toBe('checkIn');
    expect(settlingFlow([item('checkIn', 'overdue')])).toBe('checkIn');
    expect(settlingFlow([item('weighIn', 'overdue')])).toBe('weighIn');
    expect(settlingFlow([])).toBeNull();
  });
});
