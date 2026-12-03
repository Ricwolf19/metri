import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { PremiumIntroModal } from './PremiumIntroModal';

jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: () => {} }),
}));
// An account without Premium that has not seen the intro: it is due.
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u1' }, isPremium: false, hasServerAccount: true }),
}));

describe('PremiumIntroModal', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setPremiumIntroSeen(false);
  });

  // A full-screen page that did not scroll: at a large font scale its copy outgrew the
  // screen and pushed both buttons off it, leaving no way on but the system back.
  it('scrolls its copy and its actions together, so a large font never hides the buttons', async () => {
    await renderWithProviders(<PremiumIntroModal />);

    // The page is the scroll view itself (RN's host `RCTScrollView`), the buttons inside it.
    const page = screen.getByTestId('premium-intro-page');
    expect(page.type).toBe('RCTScrollView');
    expect(within(page).getByText('Your data, your call')).toBeTruthy();
    expect(within(page).getByText('See Premium')).toBeTruthy();
    expect(within(page).getByText('Maybe later')).toBeTruthy();
  });
});
