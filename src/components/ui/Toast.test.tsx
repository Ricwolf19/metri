import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { renderWithProviders } from '@/test/render';

import { ToastProvider, useToast } from './Toast';
import { claimTopBar } from './top-bar-anchor';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

const STATUS_BAR = 24;

const flat = (style: unknown) =>
  (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;

const Trigger = () => {
  const toast = useToast();
  return (
    <Pressable accessibilityRole="button" onPress={() => toast.error('Could not save')}>
      <Text>Save</Text>
    </Pressable>
  );
};

const show = () =>
  renderWithProviders(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 760 },
        insets: { top: STATUS_BAR, bottom: 0, left: 0, right: 0 },
      }}
    >
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    </SafeAreaProvider>,
  );

/** How far down the toasts' slot sits: its own translate, the anchor it follows. */
const slotTop = () => {
  const [slot] = screen.container.queryAll(
    (n) => typeof n.type === 'string' && String(n.props.className ?? '').includes('z-50'),
  );
  const [move] = (flat(slot.props.style).transform ?? []) as { translateY: number }[];
  return move.translateY;
};

describe('toast anchor', () => {
  // It sat at `insets.top + 60` everywhere, under a floating pill that tab
  // screens no longer have: 60 dp of nothing above it there.
  it('drops in just under the status bar on a screen with no top bar (a tab)', async () => {
    await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Could not save')).toBeTruthy();
    expect(slotTop()).toBe(STATUS_BAR);
  });

  it('drops in under the top bar of the screen in focus, and follows it away', async () => {
    await show();
    let release = () => {};
    await act(async () => {
      release = claimTopBar(49);
    });
    expect(slotTop()).toBe(STATUS_BAR + 49);
    await act(async () => release());
    expect(slotTop()).toBe(STATUS_BAR);
  });
});
