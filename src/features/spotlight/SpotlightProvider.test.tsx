import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { useSpotlight } from './context';
import { SpotlightProvider } from './SpotlightProvider';

const mockPush = jest.fn();
const mockNavigate = jest.fn();

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush, navigate: mockNavigate }),
}));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('@/features/training/exercises.repo', () => ({
  exercisesQuery: () => ({ all: () => [] }),
}));
// The sheet stands for its FALL: closed, its rows are still on screen and
// still take a tap until the Modal unmounts — the window a double tap hit.
jest.mock('@/components/ui/Sheet', () => ({
  PICKER_STOPS: [],
  Sheet: ({ children }: { children: React.ReactNode }) => children,
}));

const Opener = () => {
  const spotlight = useSpotlight();
  return (
    <Pressable accessibilityRole="button" onPress={() => spotlight?.open()}>
      <Text>Open search</Text>
    </Pressable>
  );
};

const row = () => screen.getByRole('button', { name: /Log food/ });

describe('SpotlightProvider', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  it('opens one pick per open, however fast the row is tapped again', async () => {
    await renderWithProviders(
      <SpotlightProvider>
        <Opener />
      </SpotlightProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Open search' }));
    await fireEvent.press(row());
    await fireEvent.press(row());
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/food/add');

    // The next open takes a pick again.
    await fireEvent.press(screen.getByRole('button', { name: 'Open search' }));
    await fireEvent.press(row());
    expect(mockPush).toHaveBeenCalledTimes(2);
  });
});
