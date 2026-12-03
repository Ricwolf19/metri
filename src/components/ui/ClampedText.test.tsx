import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ClampedText } from './ClampedText';

const BODY = 'A description long enough to run past two lines on a phone.';

/** What the native text reports once laid out: one entry per line drawn. */
const layOut = async (lineCount: number) =>
  fireEvent(screen.getByText(BODY), 'textLayout', {
    nativeEvent: { lines: Array.from({ length: lineCount }, () => ({ text: 'line' })) },
  });

describe('ClampedText', () => {
  beforeEach(() => {
    settings.setLocale('en');
  });
  afterEach(async () => {
    await cleanup();
  });

  it('offers nothing while the text fits', async () => {
    await renderWithProviders(<ClampedText lines={2}>{BODY}</ClampedText>);
    await layOut(2);
    expect(screen.queryByRole('button', { name: 'Read more' })).toBeNull();
  });

  // Owner's call, 2026-12-03: "Read more" is a toggle with a plus, never an underlined link.
  it('clamps an overflow and expands it in place with a toggle, not a link', async () => {
    await renderWithProviders(<ClampedText lines={2}>{BODY}</ClampedText>);
    await layOut(4);
    expect(screen.getByText(BODY).props.numberOfLines).toBe(2);
    expect(screen.queryByRole('link')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Read more' }));
    expect(screen.getByText(BODY).props.numberOfLines).toBeUndefined();
    const less = screen.getByRole('button', { name: 'Read less' });
    expect(less.props.accessibilityState?.expanded).toBe(true);

    await fireEvent.press(less);
    expect(screen.getByText(BODY).props.numberOfLines).toBe(2);
  });

  it('hands "Read more" to the caller when it opens the rest elsewhere', async () => {
    const onReadMore = jest.fn();
    await renderWithProviders(
      <ClampedText lines={2} onReadMore={onReadMore}>
        {BODY}
      </ClampedText>,
    );
    await layOut(3);
    const more = screen.getByRole('button', { name: 'Read more' });
    expect(more.props.accessibilityState?.expanded).toBeUndefined();
    await fireEvent.press(more);
    expect(onReadMore).toHaveBeenCalledTimes(1);
    // It navigates: the text stays clamped here.
    expect(screen.getByText(BODY).props.numberOfLines).toBe(2);
  });
});
