import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { SettingKeys, settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { MuscleDetailSheet, type MuscleDetail } from './MuscleDetailSheet';

// The sheet's surface (a Modal driven by gestures) is not under test, only what it holds.
jest.mock('@/components/ui/Sheet', () => ({
  PICKER_STOPS: [],
  Sheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
    visible ? children : null,
}));

/** The chest's drilldown, its best estimate as `muscleStrength` hands it over: kg, unrounded. */
const chest = (bestE1rmKg: number | null): ReadonlyMap<'chest', MuscleDetail> =>
  new Map([
    [
      'chest',
      {
        balance: { head: 'chest', sets: 12, status: 'optimal' },
        fatigue: { head: 'chest', index: 0.4 },
        strength: { head: 'chest', daysSince: 2, bestE1rmKg },
        exercises: [{ id: 'bench', name: 'Bench press', sets: 12 }],
      },
    ],
  ]);

const open = (bestE1rmKg: number | null) =>
  renderWithProviders(
    <MuscleDetailSheet heads={['chest']} details={chest(bestE1rmKg)} onClose={jest.fn()} />,
  );

describe('MuscleDetailSheet', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setNumberFormat('system');
    settings.setUnits('kg');
    storage.remove(SettingKeys.equipmentUnits);
  });

  it('writes the best estimate in kg in a kg gym', async () => {
    // 100 × 5 with 2 left: 123.33 kg.
    await open(100 * (1 + 7 / 30));
    expect(screen.getByText('123.3 kg')).toBeTruthy();
  });

  // A lb gym read "123.3 kg" beside sets it logs in lb: the estimate is measured
  // on the kit, so it follows the equipment unit, rounded once, in that unit.
  it('converts it to the equipment unit, rounded in that unit', async () => {
    storage.set(SettingKeys.equipmentUnits, 'lb');
    await open(100 * (1 + 7 / 30));
    // 123.33 kg is 271.9 lb (271.8 had it been rounded in kg first).
    expect(screen.getByText('271.9 lb')).toBeTruthy();
    expect(screen.queryByText(/ kg$/)).toBeNull();
  });

  it('follows the app-wide unit until the equipment one is chosen, in the number style', async () => {
    settings.setUnits('lb');
    settings.setNumberFormat('point-comma');
    await open(600);
    expect(screen.getByText('1.322,8 lb')).toBeTruthy();
  });

  it('leaves the row out with no estimate', async () => {
    await open(null);
    expect(screen.queryByText('Best est. 1RM')).toBeNull();
  });
});
