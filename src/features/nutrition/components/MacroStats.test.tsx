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

  it("says each value's share of its target", async () => {
    await renderWithProviders(
      <MacroStats macros={MACROS} targets={{ kcal: 2000, proteinG: 150, carbsG: 0, fatG: 60 }} />,
    );
    // 412.6 of 2,000 kcal and 31.4 of 150 g are both 21 %; 12.2 of 60 g, 20 %.
    expect(screen.getAllByText('21% of your target')).toHaveLength(2);
    expect(screen.getByText('20% of your target')).toBeTruthy();
    // A target of nothing measures nothing: no share is made up.
    expect(screen.getAllByText(/of your target/)).toHaveLength(3);
  });

  it('holds every value open while there is nothing to count', async () => {
    await renderWithProviders(<MacroStats macros={null} />);
    expect(screen.getAllByText('—')).toHaveLength(4);
    expect(screen.getByText('Protein')).toBeTruthy();
  });
});
