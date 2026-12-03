import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { haptic } from '@/lib/haptics';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { JumpItem } from './section-jump';
import { JumpRow } from './SectionJump';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The gesture handler's native module is not registered under Jest (Sheet.test.tsx).
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, right: 0, bottom: 34, left: 0 },
};

const ITEMS: JumpItem[] = [
  { id: 'today', label: 'diary.today' },
  { id: 'phase', label: 'nutrition.phaseSection' },
  { id: 'reports', label: 'reports.title' },
];

const row = (active: string | null, onJump = jest.fn()) =>
  renderWithProviders(
    <SafeAreaProvider initialMetrics={METRICS}>
      <JumpRow items={ITEMS} active={active} pinned={false} onJump={onJump} onLayout={jest.fn()} />
    </SafeAreaProvider>,
  );

describe('JumpRow', () => {
  beforeEach(() => {
    settings.setLocale('en');
  });

  it('lists the sections by name, in page order', async () => {
    await row(null);
    expect(screen.getAllByRole('button').map((b) => b.props.accessibilityHint)).toEqual([
      'Scrolls to this section',
      'Scrolls to this section',
      'Scrolls to this section',
    ]);
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('Phase & targets')).toBeTruthy();
    expect(screen.getByText('Reports')).toBeTruthy();
  });

  it('jumps from a chip of another section', async () => {
    const onJump = jest.fn();
    await row('phase', onJump);
    await fireEvent.press(screen.getByText('Reports'));
    expect(onJump.mock.calls).toEqual([['reports']]);
    expect(screen.queryByRole('header', { name: 'Sections' })).toBeNull();
  });

  // Owner's call, 2026-12-03: the badge of the section being read opens every
  // section at once, as the row hides most of a long tab's off its edge. The one
  // shown is checked and picking it again is no jump; a jump is never a haptic.
  it('lists every section from the lit chip, and jumps only to another one', async () => {
    const onJump = jest.fn();
    await row('phase', onJump);
    const badge = screen.getByRole('button', { name: 'Section: Phase & targets' });
    expect(badge.props.accessibilityHint).toBe('Lists every section');
    // 44 dp: a 33.5 dp pill and its slop.
    expect(badge.props.hitSlop).toEqual({ top: 6, bottom: 6 });

    await fireEvent.press(badge);
    expect(onJump).not.toHaveBeenCalled();
    expect(screen.getByRole('header', { name: 'Sections' })).toBeTruthy();
    const shown = screen.getByRole('button', { name: 'Phase & targets', selected: true });
    await fireEvent.press(shown);
    expect(onJump).not.toHaveBeenCalled();

    await fireEvent.press(badge);
    // The row's own chip, then the sheet's row.
    const today = screen.getAllByRole('button', { name: 'Today' });
    expect(today).toHaveLength(2);
    await fireEvent.press(today[1]!);
    expect(onJump.mock.calls).toEqual([['today']]);
    expect(haptic).not.toHaveBeenCalled();
  });

  it('marks the section being read, and only that one', async () => {
    await row('reports');
    const selected = screen
      .getAllByRole('button')
      .map((b) => b.props.accessibilityState?.selected ?? false);
    expect(selected).toEqual([false, false, true]);
  });
});
