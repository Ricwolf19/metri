import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { Stepper } from './Stepper';

describe('Stepper', () => {
  beforeEach(() => settings.setLocale('en'));

  it("writes its value in the lifter's number style unless it formats its own", async () => {
    settings.setNumberFormat('point-comma');
    await renderWithProviders(<Stepper label="Per week" value={1.25} onChange={() => {}} />);
    expect(screen.getByText('1,25')).toBeTruthy();
    settings.setNumberFormat('system');
  });

  it('keeps a caller formatter as it is', async () => {
    settings.setNumberFormat('point-comma');
    await renderWithProviders(<Stepper value={90} onChange={() => {}} format={(n) => `${n}s`} />);
    expect(screen.getByText('90s')).toBeTruthy();
    settings.setNumberFormat('system');
  });
});
