import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import FoodIdeas from '@/app/food/ideas';
import { MEAL_SEEDS } from '@/features/nutrition/meals';
import { settings } from '@/lib/storage';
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

describe('the meal ideas screen', () => {
  let consoleError: jest.SpiedFunction<typeof console.error>;
  beforeEach(() => {
    settings.setLocale('en');
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => consoleError.mockRestore());

  // On the emulator the list raised React's "unique key" LogBox error: each meal row
  // came out of a render helper without a key.
  it('lists every meal idea with a key of its own', async () => {
    await renderWithProviders(<FoodIdeas />);
    expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(MEAL_SEEDS.length);
    const keyWarnings = consoleError.mock.calls.filter((args: unknown[]) =>
      args.some((a) => typeof a === 'string' && a.includes('unique "key"')),
    );
    expect(keyWarnings).toEqual([]);
  });
});
