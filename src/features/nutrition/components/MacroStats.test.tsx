import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { MacroStats } from './MacroStats';

const MACROS = { kcal: 412.6, proteinG: 31.4, carbsG: 40.5, fatG: 12.2 };

/** Calories, protein, carbs, fat: each value is on screen as written. */
const expectValues = (values: string[]) => {
  for (const value of values) expect(screen.getByText(value)).toBeTruthy();
};

describe('MacroStats', () => {
  beforeEach(() => settings.setLocale('en'));

  it('writes whole calories and the grams as given', async () => {
    await renderWithProviders(<MacroStats macros={MACROS} />);
    expectValues(['413', '31.4', '40.5', '12.2']);
  });

  it('rounds the grams of a target or a total', async () => {
    await renderWithProviders(<MacroStats macros={MACROS} wholeGrams />);
    expectValues(['413', '31', '41', '12']);
  });

  it('holds every value open while there is nothing to count', async () => {
    await renderWithProviders(<MacroStats macros={null} />);
    expect(screen.getAllByText('—')).toHaveLength(4);
    expect(screen.getByText('Protein')).toBeTruthy();
  });
});
