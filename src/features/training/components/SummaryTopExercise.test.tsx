import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { setText } from '../summary-copy';
import { SummaryTopExercise } from './SummaryTopExercise';

describe('SummaryTopExercise', () => {
  beforeEach(() => settings.setLocale('en'));

  // The share card's hero writes the same set through the same helper
  // (`features/share/models.test.ts`): the card once read "102.5×5 kg".
  it('writes the top set as the share card does, with why it is the top one', async () => {
    await renderWithProviders(
      <SummaryTopExercise
        top={{
          exerciseId: 'bench',
          name: 'Barbell Bench Press',
          reason: 'progress',
          topKg: 102.5,
          topReps: 5,
          gain: 0.042,
          record: null,
          volumeKg: 1500,
        }}
        unit="kg"
      />,
    );
    expect(screen.getByText('Barbell Bench Press')).toBeOnTheScreen();
    expect(screen.getByText(setText({ weightKg: 102.5, reps: 5 }, 'kg', 'comma-point'))).toBe(
      screen.getByText('102.5 kg × 5'),
    );
    expect(screen.getByText('Estimated max +4.2 % vs your last 8 weeks')).toBeOnTheScreen();
  });
});
