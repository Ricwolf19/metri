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

/** The label of the one day drawn as today. */
const todayLabel = () =>
  screen.getByRole('button', { name: /, Today$/ }).props.accessibilityLabel as string;

describe("Home's calendar", () => {
  beforeEach(() => settings.setLocale('en'));

  // Home is never unmounted: a clock read inside the strip kept yesterday past midnight.
  it("marks the day Home's clock hands it, and moves on with it", async () => {
    const view = await renderWithProviders(<CalendarSection today="2025-03-12" />);
    expect(todayLabel()).toMatch(/^Wednesday, March 12, 2025, /);

    await view.rerender(<CalendarSection today="2025-03-13" />);
    expect(todayLabel()).toMatch(/^Thursday, March 13, 2025, /);
  });

  it("opens the month on today's month, with today marked", async () => {
    await renderWithProviders(<CalendarSection today="2025-03-12" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Month' }));
    expect(screen.getByText('March 2025')).toBeTruthy();
    expect(todayLabel()).toMatch(/^Wednesday, March 12, 2025, /);
  });
});
