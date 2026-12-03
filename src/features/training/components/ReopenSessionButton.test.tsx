import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { TopBar } from '@/components/TopBar';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ReopenSessionButton } from './ReopenSessionButton';

jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));

describe('ReopenSessionButton', () => {
  beforeEach(() => settings.setLocale('en'));

  it('reopens the session from a pill slopped to 44 dp, its meaning spelled out to a screen reader', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<ReopenSessionButton onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Reopen session' });
    // 31.5 dp drawn, 45.5 to the finger: the bar around it stays 48 dp.
    expect(String(button.props.className)).toContain('h-9');
    expect(button.props.hitSlop).toEqual({ top: 7, bottom: 7 });
    expect(button.props.accessibilityHint).toBe(
      'Opens it again to add or fix sets. Finishing again keeps its day.',
    );
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('sits at the end of the summary’s top bar, after the way back', async () => {
    await renderWithProviders(
      <TopBar
        showBack
        title="Session summary"
        subtitle="Side A"
        right={<ReopenSessionButton onPress={jest.fn()} />}
      />,
    );
    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: 'Go back' }),
      screen.getByRole('button', { name: 'Reopen session' }),
    ]);
  });
});
