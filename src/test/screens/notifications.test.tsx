import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import Notifications from '@/app/notifications';
import { settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: () => {},
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ back: () => {}, push: () => {} }),
}));
jest.mock('@/lib/haptics', () => ({ haptic: () => {} }));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
// The calendar mirror is the only module importing expo-calendar; nothing here writes to it.
jest.mock('@/features/calendar/sync', () => ({
  removeTrainingCalendar: async () => {},
  requestCalendarAccess: async () => false,
  syncTrainingCalendar: async () => {},
}));
const mockSync = jest.fn(async () => {});
jest.mock('@/features/notifications/policies', () => {
  const { settings: stored } = jest.requireActual<typeof import('@/lib/storage')>('@/lib/storage');
  return {
    getEventConfig: (e: { id: string; defaults: unknown }) =>
      stored.getEventConfig(e.id, e.defaults),
    syncNotificationEvents: () => mockSync(),
  };
});

const switchNamed = (name: string) => screen.getByRole('switch', { name });
const isOn = (name: string) => switchNamed(name).props.accessibilityState.checked;
const dayChip = (name: string) => screen.getByRole('button', { name });

/** Host texts in render order. */
const texts = () =>
  screen.container
    .queryAll((n) => typeof n.type === 'string' && typeof n.props.children === 'string')
    .map((n) => n.props.children as string);

describe('the notifications screen', () => {
  beforeEach(() => {
    storage.clearAll();
    settings.setLocale('en');
    mockSync.mockClear();
  });

  // Owner's call, 2026-12-01: clear sections with readable headings, in one order.
  it('splits into sections: all notifications, body, learning, then the phone calendar', async () => {
    await renderWithProviders(<Notifications />);
    const order = ['All notifications', 'Body', 'Learning', 'Phone calendar'].map((label) =>
      texts().indexOf(label),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // Gone with their events.
    expect(screen.queryByText('Training time')).toBeNull();
    expect(screen.queryByText('Session check-in')).toBeNull();
    expect(screen.queryByText('Calories')).toBeNull();
  });

  // Owner's call, 2026-12-01: every notification is on until the lifter says otherwise.
  it('starts with every notification on, and the calendar (not one) off', async () => {
    await renderWithProviders(<Notifications />);
    expect(isOn('Allow notifications')).toBe(true);
    expect(isOn('Weigh-in')).toBe(true);
    expect(isOn('Body measurements')).toBe(true);
    expect(isOn('Daily tip')).toBe(true);
    expect(isOn('Training days in my calendar')).toBe(false);
  });

  it('offers no count and no times for the tip, only when it may land', async () => {
    await renderWithProviders(<Notifications />);
    expect(screen.getByText(/^It lands between .+ and .+, at a different moment each day\.$/));
    expect(screen.queryByText('Times per day')).toBeNull();
  });

  // Three a week: what the weekly average needs to be judged (owner's call, 2026-12-01).
  it('weighs in on Monday, Wednesday and Friday by default, and on the days picked', async () => {
    await renderWithProviders(<Notifications />);
    expect(dayChip('Monday').props.accessibilityState.selected).toBe(true);
    expect(dayChip('Wednesday').props.accessibilityState.selected).toBe(true);
    expect(dayChip('Friday').props.accessibilityState.selected).toBe(true);
    expect(dayChip('Thursday').props.accessibilityState.selected).toBe(false);

    await fireEvent.press(dayChip('Thursday'));
    expect(settings.getEventConfig<{ weekdays: number[] }>('weigh-in', { weekdays: [] })).toEqual(
      expect.objectContaining({ weekdays: [2, 4, 5, 6], hour: 7, minute: 30 }),
    );
    expect(mockSync).toHaveBeenCalled();
  });

  it('never leaves the weigh-in on no day', async () => {
    await renderWithProviders(<Notifications />);
    await fireEvent.press(dayChip('Monday'));
    await fireEvent.press(dayChip('Wednesday'));
    await fireEvent.press(dayChip('Friday'));
    expect(dayChip('Friday').props.accessibilityState.selected).toBe(true);
    expect(
      settings.getEventConfig<{ weekdays: number[] }>('weigh-in', { weekdays: [] }).weekdays,
    ).toEqual([6]);
  });

  // Owner's call, 2026-12-01: the tape once a month, on a day the lifter picks.
  it('measures the body on the 1st by default, and on the day picked', async () => {
    await renderWithProviders(<Notifications />);
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Day of the month' }));
    expect(settings.getEventConfig<{ monthDay: number }>('measurements', { monthDay: 0 })).toEqual(
      expect.objectContaining({ monthDay: 2, hour: 7, minute: 30 }),
    );
    expect(mockSync).toHaveBeenCalled();
  });

  it('measures up to four times a month, and says on which days', async () => {
    await renderWithProviders(<Notifications />);
    const more = screen.getByRole('button', { name: 'Increase Times a month' });
    await fireEvent.press(more);
    await fireEvent.press(more);
    await fireEvent.press(more);
    expect(
      settings.getEventConfig<{ timesPerMonth: number }>('measurements', { timesPerMonth: 0 }),
    ).toEqual(expect.objectContaining({ timesPerMonth: 4 }));
    expect(screen.getByText('On days 1, 8, 15, 22 of each month.')).toBeTruthy();
    expect(screen.getByText('Starting day')).toBeTruthy();
  });

  // Owner's call, 2026-12-01: the day picked is where the spread starts, not the month's
  // first reminder — day 20 twice a month lands on the 6th and the 20th.
  it('names the day picked as the starting day of the spread', async () => {
    settings.setEventConfig('measurements', {
      enabled: true,
      hour: 7,
      minute: 30,
      weekdays: [],
      monthDay: 20,
      timesPerMonth: 2,
    });
    await renderWithProviders(<Notifications />);
    expect(screen.getByText('Starting day')).toBeTruthy();
    expect(screen.getByText('On days 6, 20 of each month.')).toBeTruthy();
    expect(screen.queryByText('Day of the month')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Starting day' }));
    expect(settings.getEventConfig<{ monthDay: number }>('measurements', { monthDay: 0 })).toEqual(
      expect.objectContaining({ monthDay: 21, timesPerMonth: 2 }),
    );
    expect(screen.getByRole('button', { name: 'Decrease Starting day' })).toBeTruthy();
    expect(screen.getByText('On days 7, 21 of each month.')).toBeTruthy();
  });

  it('says the starting day in Spanish', async () => {
    settings.setLocale('es');
    settings.setEventConfig('measurements', {
      enabled: true,
      hour: 7,
      minute: 30,
      weekdays: [],
      monthDay: 20,
      timesPerMonth: 2,
    });
    await renderWithProviders(<Notifications />);
    expect(screen.getByText('Día de inicio')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Aumentar Día de inicio' })).toBeTruthy();
    expect(screen.getByText('Los días 6, 20 de cada mes.')).toBeTruthy();
  });

  it('hides every event with the master switch off, and keeps the calendar', async () => {
    await renderWithProviders(<Notifications />);
    await fireEvent.press(switchNamed('Allow notifications'));
    expect(settings.getNotificationsEnabled()).toBe(false);
    expect(screen.queryByRole('switch', { name: 'Weigh-in' })).toBeNull();
    expect(screen.queryByText('Learning')).toBeNull();
    expect(switchNamed('Training days in my calendar')).toBeTruthy();
  });
});
