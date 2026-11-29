import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import ExerciseHistory from '@/app/training/exercise/[id]';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here. Only what the page reads is stubbed — no lifter, no sets, no database.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// A screen rendered here is the one in focus: its focus effect runs as a plain effect.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useLocalSearchParams: () => ({ id: 'barbell-back-squat' }),
    useRouter: () => ({ back: () => {}, push: () => {} }),
  };
});
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [] }) }));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('@/features/training/exercises.repo', () => ({ getExercise: () => null }));
jest.mock('@/features/training/stats.repo', () => ({
  exerciseHistoryQuery: () => null,
  groupSessions: () => [],
}));

describe('the exercise page', () => {
  beforeEach(() => settings.setLocale('es'));

  // "Top sets y sesiones a lo largo del tiempo" was the bar's one-line subtitle and cut
  // off past 1.15× text: a sentence that explains the page is its lead, and it wraps.
  it('says what it holds in its content, where the sentence wraps', async () => {
    await renderWithProviders(<ExerciseHistory />);
    const lead = screen.getByText('Top sets y sesiones a lo largo del tiempo');
    expect(lead.props.numberOfLines).toBeUndefined();
    expect(screen.getByRole('header').props.children).toBe('Historial del ejercicio');
  });
});
