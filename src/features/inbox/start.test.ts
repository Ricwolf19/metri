import { describe, expect, it } from 'vitest';

import {
  dismissedTasks,
  doneSteps,
  START_STEPS,
  startList,
  startProgress,
  startTaskId,
  startTasks,
  unreadTasks,
  type StartStep,
} from './start';

const steps = (tasks: { step: StartStep }[]) => tasks.map((task) => task.step);

describe('the first steps', () => {
  // A first look is a short list, not a backlog.
  it('are seven at most, in the order a first week takes them', () => {
    expect(START_STEPS.length).toBeLessThanOrEqual(7);
    expect(steps(startTasks(new Set()))).toEqual([
      'profile',
      'program',
      'workout',
      'weigh-in',
      'phase',
      'food',
      'photo',
    ]);
  });

  it('are each done as the data says, and ids are prefixed apart from the notes', () => {
    const tasks = startTasks(new Set(['food', 'profile']));
    expect(tasks.filter((task) => task.done).map((task) => task.step)).toEqual(['profile', 'food']);
    expect([...doneSteps(tasks)]).toEqual(['profile', 'food']);
    expect(startTaskId('weigh-in')).toBe('start:weigh-in');
  });
});

describe('startList', () => {
  it('lists every step not dismissed, done ones checked off among them', () => {
    const tasks = startTasks(new Set(['profile']));
    const listed = startList(tasks, new Set(['start:photo']));
    expect(steps(listed)).toEqual(['profile', 'program', 'workout', 'weigh-in', 'phase', 'food']);
    expect(listed[0].done).toBe(true);
  });

  // A set-up lifter never scrolls past a finished checklist.
  it('lists nothing once every step left is done', () => {
    const allButPhoto = new Set<StartStep>(START_STEPS.filter((step) => step !== 'photo'));
    const tasks = startTasks(allButPhoto);
    expect(startList(tasks, new Set())).toHaveLength(7);
    expect(startList(tasks, new Set(['start:photo']))).toEqual([]);
    expect(startList(startTasks(new Set(START_STEPS)), new Set())).toEqual([]);
  });
});

describe('the steps on the bell', () => {
  it('count while neither done, read nor dismissed', () => {
    const tasks = startTasks(new Set(['profile']));
    const unread = unreadTasks(
      tasks,
      new Set(['start:program', 'start:profile']),
      new Set(['start:photo']),
    );
    expect(steps(unread)).toEqual(['workout', 'weigh-in', 'phase', 'food']);
  });

  // A fresh install: the seven steps, nothing more.
  it('are all unread on a fresh install', () => {
    expect(unreadTasks(startTasks(new Set()), new Set(), new Set())).toHaveLength(7);
  });
});

describe('the dismissed steps', () => {
  it('are offered back only while there is still something to do', () => {
    const tasks = startTasks(new Set(['photo']));
    expect(steps(dismissedTasks(tasks, new Set(['start:photo', 'start:food'])))).toEqual(['food']);
  });
});

describe('startProgress', () => {
  it('counts the steps done out of those kept', () => {
    const tasks = startTasks(new Set(['profile', 'program', 'photo']));
    expect(startProgress(tasks, new Set())).toEqual({ done: 3, total: 7 });
    // Hiding a step takes it out of the total, done or not.
    expect(startProgress(tasks, new Set(['start:photo', 'start:food']))).toEqual({
      done: 2,
      total: 5,
    });
  });
});
