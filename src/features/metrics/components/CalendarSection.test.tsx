import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { CalendarSection } from './CalendarSection';

// The query builders run against a database that answers every chain with itself.
jest.mock('@/db/client', () => {
  const chain: object = new Proxy(() => chain, {
    get: (_target, key) => (key === 'then' ? undefined : chain),
    apply: () => chain,
  });
  return { db: chain, sqlite: {} };
});
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [], updatedAt: 1 }) }));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
// The day sheet reaches the notification scheduler; its behaviour is not the calendar's.
jest.mock('@/features/training/components/DayDetailSheet', () => ({ DayDetailSheet: () => null }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush }),
}));
// The tab's clock: re-read on focus and foreground, set by each test here.
let mockToday = '2025-03-12';
jest.mock('@/features/home/useHomeClock', () => ({
  useHomeClock: () => ({ today: mockToday, hour: 10 }),
}));

/** The label of the one day drawn as today. */
const todayLabel = () =>
  screen.getByRole('button', { name: /, Today$/ }).props.accessibilityLabel as string;

describe("Metrics' calendar", () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockToday = '2025-03-12';
    jest.clearAllMocks();
  });

  // The tab is never unmounted: a clock read inside the strip kept yesterday past midnight.
  it("marks the day the tab's clock hands it, and moves on with it", async () => {
    const view = await renderWithProviders(<CalendarSection />);
    expect(todayLabel()).toMatch(/^Wednesday, March 12, 2025, /);

    mockToday = '2025-03-13';
    await view.rerender(<CalendarSection />);
    expect(todayLabel()).toMatch(/^Thursday, March 13, 2025, /);
  });

  it("opens the month on today's month, with today marked, and back", async () => {
    await renderWithProviders(<CalendarSection />);
    await fireEvent.press(screen.getByRole('button', { name: 'Month' }));
    expect(screen.getByText('March 2025')).toBeTruthy();
    expect(todayLabel()).toMatch(/^Wednesday, March 12, 2025, /);
    await fireEvent.press(screen.getByRole('button', { name: 'Weeks' }));
    expect(screen.queryByText('March 2025')).toBeNull();
  });

  // Owner's call, 2026-12-03: the whole history is one tap from the top of Metrics.
  it('leads into the timeline', async () => {
    await renderWithProviders(<CalendarSection />);
    await fireEvent.press(screen.getByRole('button', { name: /^Timeline\. Your whole history/ }));
    expect(mockPush).toHaveBeenCalledWith('/timeline');
  });

  // The month's arrows sit on discs a step above the card: ink-800 was the card's own fill,
  // so the discs never showed (2026-12-03).
  it('draws the month arrows on discs that show on the card', async () => {
    await renderWithProviders(<CalendarSection />);
    await fireEvent.press(screen.getByRole('button', { name: 'Month' }));
    for (const name of ['Previous month', 'Next month']) {
      const disc = String(screen.getByRole('button', { name }).props.className).split(' ');
      expect(disc).toContain('bg-ink-700');
      expect(disc).not.toContain('bg-ink-800');
    }
  });
});
