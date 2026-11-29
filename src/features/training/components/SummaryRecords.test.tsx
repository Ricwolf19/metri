import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { ExerciseRecord } from '../records';
import { SummaryRecords } from './SummaryRecords';

const exercise = (name: string, topKg: number, topReps: number, record: ExerciseRecord | null) => ({
  exerciseId: name.toLowerCase(),
  name,
  topKg,
  topReps,
  isPr: record != null,
  record,
  baseline: false,
  loadless: false,
});

describe('SummaryRecords', () => {
  beforeEach(() => settings.setLocale('en'));

  // The share card's Records style prints the same set and the same reason.
  it('lists each record: its set and why it is one, through the card’s helpers', async () => {
    await renderWithProviders(
      <SummaryRecords
        unit="kg"
        exercises={[
          exercise('Bench Press', 100, 6, { kind: 'weight', weightKg: 100, reps: 6, e1rmKg: null }),
          exercise('Back Squat', 120, 5, null),
          exercise('Curl', 40, 13, { kind: 'reps', weightKg: 40, reps: 13, e1rmKg: null }),
        ]}
      />,
    );
    expect(screen.getByText('New records')).toBeOnTheScreen();
    expect(screen.getByText('100 kg × 6 · Heaviest ever')).toBeOnTheScreen();
    expect(screen.getByText('40 kg × 13 · Most reps at 40 kg')).toBeOnTheScreen();
    expect(screen.queryByText('Back Squat')).toBeNull();
  });

  it('draws nothing for a session that set none', async () => {
    await renderWithProviders(
      <SummaryRecords unit="kg" exercises={[exercise('Back Squat', 120, 5, null)]} />,
    );
    expect(screen.queryByText('New records')).toBeNull();
  });
});
