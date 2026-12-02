import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { type BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { setSyncState } from '@/features/sync/status';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { TabBar } from './TabBar';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

const INSETS = { top: 24, bottom: 16, left: 0, right: 0 };

const flat = (style: unknown) =>
  (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;

const mockNavigate = jest.fn();
const mockEmit = jest.fn(() => ({ defaultPrevented: false }));

const tab = (key: string, title: string) => ({
  route: { key, name: key },
  descriptor: { options: { title, tabBarIcon: () => null } },
});

const show = async (insets = INSETS) => {
  // The four tabs (owner's call, 2026-12-01): the knowledge base left the bar.
  const tabs = [
    tab('index', 'Home'),
    tab('training', 'Train'),
    tab('metrics', 'Metrics'),
    tab('nutrition', 'Nutrition'),
  ];
  // Only what the bar reads of the navigator's props.
  const props = {
    state: { index: 1, routes: tabs.map((t) => t.route) },
    descriptors: Object.fromEntries(tabs.map((t) => [t.route.key, t.descriptor])),
    navigation: { emit: mockEmit, navigate: mockNavigate },
  } as unknown as BottomTabBarProps;
  await renderWithProviders(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 760 }, insets }}>
      <TabBar {...props} />
    </SafeAreaProvider>,
  );
};

/** The bar's outermost box: the host view that draws its hairline. */
const barBox = () => {
  const [box, ...more] = screen.container.queryAll(
    (n) => typeof n.type === 'string' && String(n.props.className ?? '').includes('border-t'),
  );
  if (!box || more.length) throw new Error('expected one bar around the tabs');
  return box;
};

describe('TabBar', () => {
  beforeEach(() => {
    settings.setLocale('en');
    setSyncState('off');
    jest.clearAllMocks();
  });

  // The floating pill was absolute, inset 16 dp from the edges and slid off
  // screen on scroll-down: the one control every tab shares kept leaving.
  it('docks full width along the bottom, in the layout, over the safe-area inset', async () => {
    await show();
    const box = barBox();
    const style = flat(box.props.style);
    expect(style.position).toBeUndefined();
    expect(style.transform).toBeUndefined();
    expect(style.paddingBottom).toBe(INSETS.bottom);
    expect(String(box.props.className)).not.toContain('rounded');
  });

  // With no inset under it (no gesture bar, no home indicator), the tabs still
  // keep their own room at the screen's edge.
  it('keeps room under the tabs where the phone gives no inset', async () => {
    await show({ ...INSETS, bottom: 0 });
    expect(flat(barBox().props.style).paddingBottom).toBe(7);
  });

  it('gives every tab a 44 dp target, icon and label, in one tab list', async () => {
    await show();
    // A container, not an element of its own (that would merge the tabs into
    // one on iOS), so it is found by its role prop rather than `getByRole`.
    const lists = screen.container.queryAll(
      (n) => typeof n.type === 'string' && n.props.accessibilityRole === 'tablist',
    );
    expect(lists).toHaveLength(1);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    for (const t of tabs) expect(String(t.props.className)).toContain('min-h-11');
    expect(screen.getByText('Nutrition')).toBeTruthy();
  });

  // 9 px sat under every platform's floor (Material 12 sp, iOS 10 pt). At 12 the label's
  // line still fits the 44 dp tab at the font cap, so the tab adds no padding of its own,
  // and the longest label (Spanish "Nutrición") shrinks rather than clips on a narrow bar.
  it("labels each tab at Material's 12, on one line that shrinks before it clips", async () => {
    await show();
    const label = screen.getByText('Nutrition');
    expect(String(label.props.className)).toContain('text-[12px]');
    expect(label.props).toMatchObject({
      numberOfLines: 1,
      adjustsFontSizeToFit: true,
      maxFontSizeMultiplier: CONTROL_FONT_SCALE,
    });
    expect(label.props.minimumFontScale).toBeGreaterThan(0);
    expect(label.props.minimumFontScale).toBeLessThan(1);
    for (const t of screen.getAllByRole('tab')) {
      expect(String(t.props.className)).not.toMatch(/\bp[ytb]?-/);
    }
  });

  it('switches to another tab, and leaves the current one alone', async () => {
    await show();
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    expect(mockNavigate).toHaveBeenCalledWith('index');
    mockNavigate.mockClear();
    await fireEvent.press(screen.getByRole('tab', { name: 'Train' }));
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(screen.getByRole('tab', { name: 'Train' }).props.accessibilityState).toEqual({
      selected: true,
    });
  });

  // Owner's call, 2026-12-02: the sync avatar left the header; the bar's own
  // hairline carries the signal, and only when it is worth a look.
  it('carries the sync line on its hairline only when sync needs a look', async () => {
    await show();
    const line = () => screen.queryByTestId('sync-line', { includeHiddenElements: true });
    expect(line()).toBeNull();
    await act(() => setSyncState('error'));
    const node = line();
    expect(node).not.toBeNull();
    let inBar = false;
    for (let n = node?.parent; n; n = n.parent) inBar ||= n === barBox();
    expect(inBar).toBe(true);
  });
});
