import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { SyncPanel } from './SyncPanel';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockSwitch = { paused: true };
const mockAuth = { isPremium: true };
const mockPush = jest.fn();

jest.mock('./paused', () => ({
  get SYNC_PAUSED() {
    return mockSwitch.paused;
  },
}));
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ isPremium: mockAuth.isPremium }),
}));
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush }),
}));
// The sheet's surface (a Modal driven by gestures) is not under test, only what
// it holds: its header's title, as the sheet draws it, and its body.
jest.mock('@/components/ui/Sheet', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  const MockSheet = ({
    visible,
    title,
    children,
  }: {
    visible: boolean;
    title?: string;
    children: React.ReactNode;
  }) =>
    visible ? (
      <>
        {title ? <MockText accessibilityRole="header">{title}</MockText> : null}
        {children}
      </>
    ) : null;
  return { PICKER_STOPS: [], Sheet: MockSheet };
});

const LEGEND = 'A red line over the tabs: the last sync failed';

describe('SyncPanel', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
    mockSwitch.paused = true;
    mockAuth.isPremium = true;
  });

  // Owner's call, 2026-12-01: sync is paused for maintenance, said plainly and
  // never as an error — no legend of colours that cannot show, no red.
  it('tells Premium sync is paused, with the way to the plan and its export', async () => {
    const onClose = jest.fn();
    await renderWithProviders(<SyncPanel visible onClose={onClose} />);
    expect(screen.getByText(/paused for maintenance, so nothing is sent or received/)).toBeTruthy();
    expect(screen.queryByText(LEGEND)).toBeNull();
    expect(screen.queryByText(/failed/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Your plan' }));
    expect(onClose).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/plan');
  });

  it('keeps the Premium pitch for a free account, and says sync is paused', async () => {
    mockAuth.isPremium = false;
    await renderWithProviders(<SyncPanel visible onClose={jest.fn()} />);
    expect(screen.getByText(/It is a Premium perk/)).toBeTruthy();
    expect(screen.getByText(/Cloud sync is paused for maintenance for now/)).toBeTruthy();
  });

  // Its name is the sheet's header, not a second title under an empty header row.
  it('is titled by its sheet’s header, once', async () => {
    await renderWithProviders(<SyncPanel visible onClose={jest.fn()} />);
    expect(screen.getByRole('header', { name: 'Sync status' })).toBeTruthy();
    expect(screen.getAllByText('Sync status')).toHaveLength(1);
  });

  it('shows the sync line’s legend again once the switch is off', async () => {
    mockSwitch.paused = false;
    await renderWithProviders(<SyncPanel visible onClose={jest.fn()} />);
    expect(screen.getByText(LEGEND)).toBeTruthy();
    expect(screen.queryByText(/paused for maintenance/)).toBeNull();
  });
});
