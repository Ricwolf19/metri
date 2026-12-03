import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import type { DueItem, DueStatus } from '@/features/metrics/due';
import { settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { DueBanner } from './DueBanner';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush }),
}));
// The readings and the reminders are `useBodyDue`'s (`due.test.ts`); the banner draws them.
let mockItems: DueItem[] = [];
jest.mock('@/features/metrics/useBodyDue', () => ({
  useBodyDue: () => ({ items: mockItems, lastWeightKg: 80 }),
}));
jest.mock('@/features/body/components/WeighInSheet', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    WeighInSheet: ({ visible }: { visible: boolean }) =>
      visible ? <MockText>Weigh-in sheet</MockText> : null,
  };
});

const TODAY = '2026-12-03';

const status = (over: Partial<DueStatus>): DueStatus => ({
  state: 'ok',
  last: '2026-11-30',
  since: null,
  next: '2026-12-04',
  ...over,
});
const items = (weighIn: Partial<DueStatus>, checkIn: Partial<DueStatus>): DueItem[] => [
  { kind: 'weighIn', status: status(weighIn) },
  { kind: 'checkIn', status: status(checkIn) },
];

describe("Home's due banner", () => {
  beforeEach(() => {
    storage.clearAll();
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  it('draws nothing while every reading is up to date', async () => {
    mockItems = items({}, { state: 'off', last: null, next: null });
    await renderWithProviders(<DueBanner userId="u1" today={TODAY} />);
    expect(screen.queryByText(/Time to/)).toBeNull();
  });

  // In words as well as tone: overdue says so, and since when.
  it('names an overdue weigh-in and opens the quick weigh-in', async () => {
    mockItems = items({ state: 'overdue', since: '2026-12-02' }, {});
    await renderWithProviders(<DueBanner userId="u1" today={TODAY} />);
    expect(screen.getByText('Overdue')).toBeTruthy();
    expect(screen.getByText('Time to weigh in')).toBeTruthy();
    expect(screen.getByText(/^Weigh-in: overdue since /)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Weigh in' }));
    expect(screen.getByText('Weigh-in sheet')).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });

  // The check-in takes the scale too: one sitting settles both.
  it('asks for both in one check-in', async () => {
    mockItems = items({ state: 'due', since: TODAY }, { state: 'due', since: TODAY });
    await renderWithProviders(<DueBanner userId="u1" today={TODAY} />);
    expect(screen.getByText('Due today')).toBeTruthy();
    expect(screen.getByText('Time to weigh in and check in')).toBeTruthy();
    expect(screen.getByText('Weigh-in: due today')).toBeTruthy();
    expect(screen.getByText('Check-in: due today')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Check in' }));
    expect(mockPush).toHaveBeenCalledWith('/body/checkin');
  });

  it('starts a history that has no reading yet', async () => {
    mockItems = items({ state: 'due', last: null }, {});
    await renderWithProviders(<DueBanner userId="u1" today={TODAY} />);
    expect(screen.getByText('Start your history')).toBeTruthy();
    expect(screen.getByText('Weigh-in: none logged yet')).toBeTruthy();
  });

  // Owner's call, 2026-12-03: never put away for good.
  it('hides until tomorrow, and asks again the next day', async () => {
    mockItems = items({ state: 'overdue', since: '2026-12-02' }, {});
    const view = await renderWithProviders(<DueBanner userId="u1" today={TODAY} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Hide until tomorrow' }));
    expect(screen.queryByText('Time to weigh in')).toBeNull();

    await view.rerender(<DueBanner userId="u1" today={TODAY} />);
    expect(screen.queryByText('Time to weigh in')).toBeNull();

    await view.rerender(<DueBanner userId="u1" today="2026-12-04" />);
    expect(screen.getByText('Time to weigh in')).toBeTruthy();
  });

  it('reads in Spanish', async () => {
    settings.setLocale('es');
    mockItems = items({ state: 'overdue', since: '2026-12-02' }, { state: 'due', since: TODAY });
    await renderWithProviders(<DueBanner userId="u1" today={TODAY} />);
    expect(screen.getByText('Hora de pesarte y hacer tu check-in')).toBeTruthy();
    expect(screen.getByText(/^Pesaje: pendiente desde el /)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hacer check-in' })).toBeTruthy();
  });
});
