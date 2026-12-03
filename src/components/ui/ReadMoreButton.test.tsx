import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ReadMoreButton } from './ReadMoreButton';

const textStyle = (label: string) => {
  const style = StyleSheet.flatten(screen.getByText(label).props.style) ?? {};
  return style as { textDecorationLine?: string };
};

describe('ReadMoreButton', () => {
  beforeEach(() => {
    settings.setLocale('en');
  });
  afterEach(async () => {
    await cleanup();
  });

  // Owner's call, 2026-12-03: "Read more" always carries a plus, and never looks like the
  // underlined links beside it.
  it('reads "Read more" with a plus, as a button and not a link', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<ReadMoreButton onPress={onPress} />);
    expect(screen.queryByRole('link')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Read more' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('read-more-plus')).toBeTruthy();
    expect(screen.queryByTestId('read-more-minus')).toBeNull();
    expect(textStyle('Read more').textDecorationLine).not.toBe('underline');
  });

  it('reads "Read less" with a minus once open, and speaks the state', async () => {
    await renderWithProviders(<ReadMoreButton expanded onPress={() => {}} />);
    const button = screen.getByRole('button', { name: 'Read less' });
    expect(button.props.accessibilityState?.expanded).toBe(true);
    expect(screen.getByTestId('read-more-minus')).toBeTruthy();
    expect(screen.queryByTestId('read-more-plus')).toBeNull();
  });

  // A "Read more" that opens the detail elsewhere has no state to speak.
  it('keeps the spoken name it is given, with no expanded state when it navigates', async () => {
    await renderWithProviders(
      <ReadMoreButton onPress={() => {}} accessibilityLabel="Read more about Foundations" />,
    );
    const button = screen.getByRole('button', { name: 'Read more about Foundations' });
    expect(button.props.accessibilityState?.expanded).toBeUndefined();
  });

  it('speaks Spanish', async () => {
    settings.setLocale('es');
    await renderWithProviders(<ReadMoreButton expanded={false} onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Leer más' })).toBeTruthy();
  });
});
