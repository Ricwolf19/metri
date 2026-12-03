import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import type { SetLog } from '@/db/schema';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { exerciseDone } from '../exercise-done';
import { ExerciseDoneCard } from './ExerciseDoneCard';

const set = (weightKg: number, reps: number, rir: number | null = 2): SetLog => ({
  id: `s-${weightKg}-${reps}`,
  workoutLogId: 'today',
  exerciseId: 'bench',
  setNumber: 1,
  weightKg,
  reps,
  rpe: null,
  rir,
  isWarmup: false,
  isFailure: false,
  notes: null,
  restBeforeSeconds: null,
  load: null,
  createdAt: new Date(2026, 11, 3),
  updatedAt: null,
});

type Stats = Parameters<typeof exerciseDone>[0];

const stats = (over: Partial<Stats> = {}) =>
  exerciseDone({
    sets: [set(60, 8), set(62.5, 8), set(62.5, 7)],
    planned: 3,
    skipped: new Set(),
    previous: null,
    history: [],
    loadless: false,
    session: { logId: 'today', startedAt: 0 },
    ...over,
  });

const mount = async (props: Partial<ComponentProps<typeof ExerciseDoneCard>> = {}) => {
  const onNext = jest.fn();
  const onAddSet = jest.fn();
  const onShown = jest.fn();
  const view = await renderWithProviders(
    <ExerciseDoneCard
      stats={stats()}
      unit="kg"
      next={{ name: 'Back squat' }}
      onNext={onNext}
      onAddSet={onAddSet}
      celebrate={false}
      onShown={onShown}
      {...props}
    />,
  );
  return { onNext, onAddSet, onShown, view };
};

describe('ExerciseDoneCard', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setNumberFormat('system');
  });
  afterEach(async () => {
    await cleanup();
  });

  it('says the exercise is complete with its sets, top set and volume', async () => {
    await mount();
    expect(screen.getByRole('header', { name: 'Exercise complete' })).toBeTruthy();
    expect(screen.getByLabelText('Sets: 3/3')).toBeTruthy();
    expect(screen.getByLabelText('Best set: 62.5 kg × 8')).toBeTruthy();
    expect(screen.getByLabelText('Volume: 1,417.5 kg')).toBeTruthy();
  });

  it('draws the sets as a meter: done, skipped, and extra after the plan', async () => {
    await mount({
      stats: stats({ sets: [set(60, 8), set(60, 8), set(60, 8)], skipped: new Set([1]) }),
    });
    expect(screen.getByLabelText('Sets: 3/3')).toBeTruthy();
    // Decoration a screen reader skips: the Sets number says it in words.
    const marks = (kind: string) =>
      screen.getAllByTestId(`done-mark-${kind}`, { includeHiddenElements: true });
    expect(marks('logged')).toHaveLength(2);
    expect(marks('skipped')).toHaveLength(1);
    expect(marks('extra')).toHaveLength(1);
  });

  it('compares with last time in neutral numbers', async () => {
    await mount({
      stats: stats({
        sets: [set(62.5, 8), set(62.5, 8)],
        planned: 2,
        previous: [set(60, 8), set(60, 8)],
      }),
    });
    expect(screen.getByText('Vs last time: +40 kg · e1RM +4.2 %')).toBeTruthy();
  });

  it('says nothing of last time when there was none', async () => {
    await mount();
    expect(screen.queryByText(/^Vs last time/)).toBeNull();
  });

  it('counts body weight in reps', async () => {
    await mount({
      stats: stats({
        sets: [set(0, 12, null), set(0, 10, null)],
        planned: 2,
        previous: [set(0, 10, null), set(0, 9, null)],
        loadless: true,
      }),
    });
    expect(screen.getByLabelText('Best set: 12 reps')).toBeTruthy();
    expect(screen.getByLabelText('Reps: 22')).toBeTruthy();
    expect(screen.getByText('Vs last time: +3 reps')).toBeTruthy();
  });

  it('names the record the summary will name', async () => {
    const at = (day: number) => new Date(2026, 10, day);
    const past = (logId: string, day: number) => ({
      logId,
      startedAt: at(day).getTime(),
      finishedAt: at(day).getTime(),
      prior: 0,
      sets: [
        {
          weightKg: 60,
          reps: 8,
          rir: 2,
          logged: true,
          open: false,
          n: 10,
          load: null,
          ordinal: 0,
          restBeforeSeconds: null,
          at: at(day).getTime(),
        },
      ],
    });
    await mount({ stats: stats({ history: [past('a', 1), past('b', 8)] }) });
    expect(screen.getByText('New record')).toBeTruthy();
    expect(screen.getByText(/Best estimated max · /)).toBeTruthy();
  });

  it('goes on from its arrow, or opens one more set', async () => {
    const { onNext, onAddSet } = await mount();
    expect(screen.getByText('Up next: Back squat')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Next exercise: Back squat' }));
    expect(onNext).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Add a set' }));
    expect(onAddSet).toHaveBeenCalledTimes(1);
  });

  it('has no arrow with nothing else open', async () => {
    await mount({ next: null });
    expect(screen.queryByRole('button', { name: /^Next exercise/ })).toBeNull();
    expect(screen.queryByText(/^Up next/)).toBeNull();
  });

  it('waits, its actions disabled, while a set is corrected', async () => {
    const { onNext, onAddSet } = await mount({ locked: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Next exercise: Back squat' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add a set' }));
    expect(onNext).not.toHaveBeenCalled();
    expect(onAddSet).not.toHaveBeenCalled();
  });

  // It scrolls into view only as it lands: a page opened on a done exercise stays put.
  it('asks to be scrolled into view once, and only when it celebrates', async () => {
    const quiet = await mount();
    await fireEvent(screen.getByTestId('exercise-done'), 'layout', {});
    expect(quiet.onShown).not.toHaveBeenCalled();
    await cleanup();
    const landing = await mount({ celebrate: true });
    await fireEvent(screen.getByTestId('exercise-done'), 'layout', {});
    await fireEvent(screen.getByTestId('exercise-done'), 'layout', {});
    expect(landing.onShown).toHaveBeenCalledTimes(1);
  });

  it('speaks Spanish', async () => {
    settings.setLocale('es');
    await mount();
    expect(screen.getByRole('header', { name: 'Ejercicio completado' })).toBeTruthy();
    expect(screen.getByLabelText('Mejor serie: 62.5 kg × 8')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Siguiente ejercicio: Back squat' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Agregar una serie' })).toBeTruthy();
  });
});
