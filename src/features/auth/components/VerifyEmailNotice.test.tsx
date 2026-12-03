import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { AuthRejectedError } from '../auth-errors';
import { VerifyEmailNotice } from './VerifyEmailNotice';

// The cooldown outlives a screen (module memory), so each test waits on a key of its own.
let mockKey = 'verify:test-0';
const mockSend = jest.fn<(email: string) => Promise<void>>();
jest.mock('../email-links', () => ({
  get VERIFY_COOLDOWN() {
    return mockKey;
  },
  sendVerificationLink: (email: string) => mockSend(email),
}));
const mockCapture = jest.fn();
jest.mock('@/lib/telemetry', () => ({ captureError: (e: unknown) => mockCapture(e) }));

let run = 0;
beforeEach(() => {
  run += 1;
  mockKey = `verify:test-${run}`;
  mockSend.mockReset();
  mockCapture.mockReset();
  settings.setLocale('en');
});

describe('VerifyEmailNotice', () => {
  it('sends one link per double tap, then waits a minute before the next', async () => {
    let answer: () => void = () => {};
    mockSend.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          answer = resolve;
        }),
    );
    await renderWithProviders(<VerifyEmailNotice email="ana@example.com" reason="unverified" />);

    await fireEvent.press(screen.getByText('Send a new link'));
    await fireEvent.press(screen.getByRole('button'));
    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(mockSend).toHaveBeenCalledWith('ana@example.com');

    answer();
    // Worded the same whether or not the address has an account.
    expect(
      await screen.findByText(
        'If ana@example.com is waiting to be confirmed, a new link is on its way.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Send a new link in 1:00')).toBeTruthy();
    expect(screen.getByRole('button').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('waits as long as a 429 asks, and says so', async () => {
    mockSend.mockRejectedValue(new AuthRejectedError(429, null, 'Too many requests.', 1800));
    await renderWithProviders(<VerifyEmailNotice email="ana@example.com" reason="unverified" />);

    await fireEvent.press(screen.getByText('Send a new link'));
    expect(await screen.findByText('Too many attempts. Try again in 30 min.')).toBeTruthy();
    expect(screen.getByText('Send a new link in 30:00')).toBeTruthy();
    // A refusal is an answer, not a defect.
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it("says when the server can't be reached, and lets the person retry", async () => {
    mockSend.mockRejectedValue(new TypeError('fetch failed: offline'));
    await renderWithProviders(<VerifyEmailNotice email="ana@example.com" reason="signedUp" />);

    expect(
      screen.getByText(
        'We sent a link to ana@example.com. Open it to confirm your account, then sign in here.',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Send a new link'));
    expect(
      await screen.findByText("Couldn't reach the server. Check your connection and try again."),
    ).toBeTruthy();
    expect(screen.getByText('Send a new link')).toBeTruthy();
  });
});
