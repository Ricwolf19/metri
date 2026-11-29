import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { weekObjective } from '../week-objective';
import { WeekObjectiveLine } from './WeekObjectiveLine';

const now = [{ sets: 4, reps: 6, rirMin: 2, rirMax: 3 }];
const last = { groups: [{ sets: 4, reps: 6, rirMin: 3, rirMax: 4 }], otherPhase: null };

describe('WeekObjectiveLine', () => {
  it('reads the change and, when the hint agrees, which way the load goes', async () => {
    settings.setLocale('en');
    const agrees = weekObjective({ now, last, startHint: 92.5, lastStart: 90 })!;
    await renderWithProviders(<WeekObjectiveLine objective={agrees} />);
    expect(
      screen.getByText('This week RIR 2-3 (last week RIR 3-4): add a little weight'),
    ).toBeTruthy();
  });

  it('reads the change alone when the hint does not move with the plan', async () => {
    settings.setLocale('es');
    const flat = weekObjective({ now, last, startHint: 90, lastStart: 90 })!;
    await renderWithProviders(<WeekObjectiveLine objective={flat} />);
    expect(screen.getByText('Esta semana RIR 2-3 (la semana pasada RIR 3-4)')).toBeTruthy();
  });
});
