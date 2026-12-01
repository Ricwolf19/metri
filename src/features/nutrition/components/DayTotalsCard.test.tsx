import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { DayTotalsCard } from './DayTotalsCard';

const TOTALS = { kcal: 1640.4, proteinG: 120.2, carbsG: 150, fatG: 55.6, fiberG: 18 };
const TARGETS = { kcal: 2200, proteinG: 180, carbsG: 230, fatG: 70 };

describe('DayTotalsCard', () => {
  beforeEach(() => settings.setLocale('en'));

  it('reads the day against the phase: the ring, what is left, each macro and fiber', async () => {
    await renderWithProviders(<DayTotalsCard totals={TOTALS} targets={TARGETS} />);
    expect(screen.getByText('1,640')).toBeTruthy();
    expect(screen.getByText('of 2,200 kcal')).toBeTruthy();
    expect(screen.getByText('560 kcal left')).toBeTruthy();
    expect(screen.getByLabelText('1,640 of 2,200 kcal eaten')).toBeTruthy();
    // Fiber's target follows the calories: 14 g per 1,000 kcal.
    expect(screen.getByText(/^18 \/ 31 g$/)).toBeTruthy();
    expect(screen.getByText(/^120 \/ 180 g$/)).toBeTruthy();
  });

  // No red on food: going over is said in words, never coloured as a failure.
  it('says how far over, in words', async () => {
    await renderWithProviders(
      <DayTotalsCard totals={{ ...TOTALS, kcal: 2450 }} targets={TARGETS} />,
    );
    expect(screen.getByText('250 kcal over')).toBeTruthy();
  });

  it('still shows the totals with no phase, and no target to read them against', async () => {
    await renderWithProviders(<DayTotalsCard totals={TOTALS} targets={null} />);
    expect(screen.getByText('1,640')).toBeTruthy();
    expect(screen.getByText('kcal')).toBeTruthy();
    expect(screen.queryByText(/left|over/)).toBeNull();
    expect(screen.getByText(/^120 g$/)).toBeTruthy();
  });
});
