import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { haptic } from '@/lib/haptics';
import { renderWithProviders } from '@/test/render';

import { Switch } from './Switch';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));

describe('Switch', () => {
  it('reports its state and flips it on a tap, with the matching cue', async () => {
    const onValueChange = jest.fn();
    await renderWithProviders(
      <Switch value={false} onValueChange={onValueChange} accessibilityLabel="Daily tip" />,
    );
    const toggle = screen.getByRole('switch', { name: 'Daily tip' });
    expect(toggle.props.accessibilityState).toMatchObject({ checked: false, disabled: false });

    await fireEvent.press(toggle);
    expect(onValueChange).toHaveBeenCalledWith(true);
    expect(haptic).toHaveBeenLastCalledWith('toggleOn');
  });

  it('turns off from on', async () => {
    const onValueChange = jest.fn();
    await renderWithProviders(
      <Switch value onValueChange={onValueChange} accessibilityLabel="Weigh-in" />,
    );
    await fireEvent.press(screen.getByRole('switch', { name: 'Weigh-in' }));
    expect(onValueChange).toHaveBeenCalledWith(false);
    expect(haptic).toHaveBeenLastCalledWith('toggleOff');
  });

  it('does nothing while disabled', async () => {
    const onValueChange = jest.fn();
    await renderWithProviders(
      <Switch value onValueChange={onValueChange} disabled accessibilityLabel="Calendar" />,
    );
    const toggle = screen.getByRole('switch', { name: 'Calendar' });
    expect(toggle.props.accessibilityState).toMatchObject({ checked: true, disabled: true });
    await fireEvent.press(toggle);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
