import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { setSyncState } from './status';
import { SyncLine } from './SyncLine';

let mockReduced = false;
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useReducedMotion: () => mockReduced,
}));

/** `syncing` surfaces only once a cycle outlives 600 ms (`status.ts`). Real
 * time: React's scheduler keeps the timer it found first, so fake ones swapped
 * per test never flush it. */
const pastDebounce = () => new Promise<void>((done) => setTimeout(done, 650));

const line = () => screen.queryByTestId('sync-line', { includeHiddenElements: true });
/** The views painted in a tone, inside the line. */
const painted = (tone: string) =>
  screen.container.queryAll(
    (n) => typeof n.type === 'string' && String(n.props.className ?? '').includes(tone),
  );

describe('SyncLine', () => {
  beforeEach(() => {
    settings.setLocale('en');
    setSyncState('off');
    mockReduced = false;
  });

  // Owner's call, 2026-12-02: useful, not annoying — the calm states draw nothing.
  it('draws nothing while sync is off, paused, backed up or offline', async () => {
    await renderWithProviders(<SyncLine />);
    for (const state of ['off', 'paused', 'synced', 'offline'] as const) {
      await act(() => setSyncState(state));
      expect(line()).toBeNull();
    }
  });

  it('sweeps while a cycle runs, past the debounce that hides a quick one', async () => {
    await renderWithProviders(<SyncLine />);
    await act(() => setSyncState('syncing'));
    expect(line()).toBeNull();
    await act(() => pastDebounce());
    expect(line()).not.toBeNull();
    expect(painted('bg-info')).toHaveLength(1);
  });

  it('stands still in red after a failure, and is never read out', async () => {
    await renderWithProviders(<SyncLine />);
    await act(() => setSyncState('error'));
    const node = line();
    expect(node?.props).toMatchObject({
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
      pointerEvents: 'none',
    });
    expect(painted('bg-red-400')).toHaveLength(1);
  });

  // Reduce motion: a cycle under way is a still, muted sky line, not a sweep.
  it('holds the sweep still when the system asks for less motion', async () => {
    mockReduced = true;
    await renderWithProviders(<SyncLine />);
    await act(() => setSyncState('syncing'));
    await act(() => pastDebounce());
    const [still] = painted('bg-info');
    expect(String(still.props.className)).toContain('opacity-60');
    expect(String(still.props.className)).toContain('flex-1');
  });
});
