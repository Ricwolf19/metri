import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { TabScreen } from './TabScreen';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockOpen = jest.fn();
const mockScreen = jest.fn();
jest.mock('@/features/spotlight/SpotlightProvider', () => ({
  useSpotlight: () => ({ open: mockOpen }),
}));
// The frame's own behaviour (keyboard, bar, hold-at-top) is `Screen`'s, tested
// there; here only what a tab hands it matters.
jest.mock('./ui/Screen', () => ({
  Screen: (props: { children: React.ReactNode }) => {
    mockScreen(props);
    return props.children;
  },
}));
// The row's controls (avatar, sync, menu) are `TabHeader`'s, tested there.
jest.mock('./TabHeader', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    TabHeader: ({ title, subtitle }: { title: string; subtitle?: string }) => (
      <MockText>{subtitle ? `${title} / ${subtitle}` : title}</MockText>
    ),
  };
});

describe('TabScreen', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // Every tab is the same frame: a scroll screen under the status bar only (the
  // docked bar holds the bottom inset) that opens the spotlight on a hold at its top.
  it('frames a tab as a scroll screen that opens the spotlight', async () => {
    await renderWithProviders(
      <TabScreen title="Nutrition" subtitle="What you ate today.">
        <Text>Body</Text>
      </TabScreen>,
    );
    expect(mockScreen).toHaveBeenCalledWith(
      expect.objectContaining({ scroll: true, edges: ['top'], onPullHold: mockOpen }),
    );
    expect(screen.getByText('Nutrition / What you ate today.')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
  });
});
