import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { LoadPickerField } from './LoadPickerField';

describe('LoadPickerField', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setNumberFormat('system');
  });

  // Owner's report (2026-12-01): "Pick the load" never fit in the box beside the reps.
  it('stays an empty box with no stand-in text, named for a screen reader', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <LoadPickerField
        value=""
        unitLabel="kg"
        onPress={onPress}
        hint="Opens the plates and pins"
      />,
    );
    expect(screen.queryByText('Pick the load')).toBeNull();
    const field = screen.getByRole('button', { name: 'Weight (kg)' });
    expect(field.props.accessibilityHint).toBe('Opens the plates and pins');
    // The unit stays in its own box.
    expect(screen.getByText('kg')).toBeTruthy();
    await fireEvent.press(field);
    expect(onPress).toHaveBeenCalled();
  });

  it('shows the load, in the lifter’s decimal separator', async () => {
    settings.setNumberFormat('point-comma');
    await renderWithProviders(
      <LoadPickerField value="62.5" unitLabel="kg" onPress={jest.fn()} hint="" />,
    );
    expect(screen.getByText('62,5')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Weight: 62,5 kg' })).toBeTruthy();
  });
});
