import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { WeightButton } from '@/features/training/components/WeightButton';
import { useT } from '@/i18n';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { useNumberFormat } from './useNumberFormat';

/** A weight drawn by a session row and a line `t` writes, beside the setter Settings calls. */
const Harness = () => {
  const t = useT();
  const { setFormat } = useNumberFormat();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="1.234,5"
        onPress={() => setFormat('point-comma')}
      />
      <WeightButton kg={500} unit="lb" />
      <Text>{t('dayDetail.setsLine', { count: 12, volume: 23000, unit: 'lb' })}</Text>
    </>
  );
};

describe('useNumberFormat', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setNumberFormat('system');
  });

  it('a format chosen in Settings reaches every number on screen, t included', async () => {
    await renderWithProviders(<Harness />);
    // System, in English: "1,234.5".
    expect(screen.getByText('1,102.5 lb')).toBeTruthy();
    expect(screen.getByText('12 sets · 23,000 lb')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('1.234,5'));

    expect(screen.getByText('1.102,5 lb')).toBeTruthy();
    expect(screen.getByText('12 sets · 23.000 lb')).toBeTruthy();
    // A device setting: the next launch opens on it.
    expect(settings.getNumberFormat()).toBe('point-comma');
  });

  it('system writes Spanish the Mexican way, like the dates', async () => {
    settings.setLocale('es');
    await renderWithProviders(<Harness />);
    expect(screen.getByText('1,102.5 lb')).toBeTruthy();
    expect(screen.getByText('12 series · 23,000 lb')).toBeTruthy();
  });
});
