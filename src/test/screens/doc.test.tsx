import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import DocDetail from '@/app/docs/[id]';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// "On this page" and the topic browser are sheets: the gesture handler's native module is
// not registered under Jest, so its own mock stands in (as in Sheet.test).
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);
const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useLocalSearchParams: () => mockParams,
    useNavigation: () => ({ addListener: () => () => {} }),
    useRouter: () => ({ back: jest.fn(), push: mockPush }),
  };
});

const open = async (id: string) => {
  mockParams = { id };
  await renderWithProviders(<DocDetail />);
};

describe('a guide', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // Owner's call, 2026-12-01: a guide reads like a page of metri.info's docs — its section
  // in the bar, a big title and the description in the page.
  it('names its section in the bar and carries its own title and description', async () => {
    await open('progressive-overload');
    const [bar, title] = screen.getAllByRole('header');
    expect(bar.props.children).toBe('Training');
    expect(title.props.children).toBe('Progressive overload');
    expect(
      screen.getByText(
        'The one principle that drives every gain, and practical ways to apply it without burning out.',
      ),
    ).toBeTruthy();
  });

  it('lists its sections under "On this page"', async () => {
    await open('progressive-overload');
    await fireEvent.press(screen.getByRole('button', { name: 'On this page' }));
    expect(screen.getByText('Ways to add load')).toBeTruthy();
    expect(screen.getByText('Sources & references')).toBeTruthy();
  });

  // Reading on stays inside the section; the first guide of one has nothing before it.
  it('pages to the next guide of its section, never across', async () => {
    await open('progressive-overload');
    expect(screen.queryByRole('button', { name: /^Previous:/ })).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Next: Intensity & proximity to failure' }),
    );
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/docs/[id]',
      params: { id: 'training-intensity' },
    });
  });

  it('opens the tree on its own section and guide, and goes to another', async () => {
    await open('progressive-overload');
    await fireEvent.press(screen.getByRole('button', { name: 'Browse guides' }));
    // Its section is open, and its own sections are listed under it.
    expect(screen.getAllByText('Ways to add load').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Recovery' }));
    await fireEvent.press(screen.getByText('Improve your sleep quality'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/docs/[id]',
      params: { id: 'sleep-quality' },
    });
  });

  it('scrolls to a section of itself instead of opening itself again', async () => {
    await open('progressive-overload');
    await fireEvent.press(screen.getByRole('button', { name: 'Browse guides' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Double progression' }));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('opens at a section of another guide from the tree', async () => {
    await open('progressive-overload');
    await fireEvent.press(screen.getByRole('button', { name: 'Browse guides' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Sections of Intensity & proximity to failure' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'What RIR means' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/docs/[id]',
      params: { id: 'training-intensity', section: 'what-rir-means' },
    });
  });
});
