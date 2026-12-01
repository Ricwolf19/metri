import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import Explore from '@/app/explore';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
const mockPush = jest.fn();
const mockBack = jest.fn();
// A screen rendered here is the one in focus: its focus effect runs as a plain effect, and no
// transition ever ends (the deferred topics wait out their fallback).
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useLocalSearchParams: () => ({}),
    useNavigation: () => ({ addListener: () => () => {} }),
    useRouter: () => ({ back: mockBack, push: mockPush }),
  };
});

describe('the knowledge base', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // Owner's call, 2026-12-01: four tabs, and the knowledge base one tap away from the book in
  // every tab's header — a nested screen, so its way out is Back, not a tab.
  it('is a nested screen: a top bar with Back and its title, no tab header', async () => {
    await renderWithProviders(<Explore />);
    expect(screen.getByRole('header').props.children).toBe('Guides & tools');
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
    // The tab header's controls (the sync avatar, the beta flask, the menu) are a tab's own.
    expect(screen.queryByRole('button', { name: 'More options' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Guides & tools' })).toBeNull();
  });

  // The quick answers' glyph left the header for the book: they open first in here instead.
  it('leads with the quick answers, then the knowledge check', async () => {
    await renderWithProviders(<Explore />);
    // Host texts in render order: the answers come before the check and every topic.
    const texts = screen.container
      .queryAll((n) => typeof n.type === 'string' && typeof n.props.children === 'string')
      .map((n) => n.props.children as string);
    const answers = texts.indexOf('Quick answers');
    expect(answers).toBeGreaterThanOrEqual(0);
    expect(answers).toBeLessThan(texts.indexOf('Knowledge check'));
    expect(answers).toBeLessThan(texts.indexOf('Getting started'));
    await fireEvent.press(screen.getByText('Quick answers'));
    expect(mockPush).toHaveBeenCalledWith('/faq');
  });

  it('finds the quick answers by name in its search', async () => {
    await renderWithProviders(<Explore />);
    await fireEvent.changeText(screen.getByPlaceholderText('Search'), 'quick ans');
    await fireEvent.press(screen.getByText('Quick answers'));
    expect(mockPush).toHaveBeenCalledWith('/faq');
  });
});
