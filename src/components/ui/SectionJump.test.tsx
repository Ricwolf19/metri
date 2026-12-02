import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { JumpItem } from './section-jump';
import { JumpRow } from './SectionJump';

const ITEMS: JumpItem[] = [
  { id: 'today', label: 'diary.today' },
  { id: 'phase', label: 'nutrition.phaseSection' },
  { id: 'reports', label: 'reports.title' },
];

const row = (active: string | null, onJump = jest.fn()) =>
  renderWithProviders(
    <JumpRow items={ITEMS} active={active} pinned={false} onJump={onJump} onLayout={jest.fn()} />,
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

  // A jump is not a choice: the chip of the section in view is tapped again to
  // come back to its top, unlike `ChipRow`, which ignores its chosen chip.
  it('jumps on every tap, the lit chip included', async () => {
    const onJump = jest.fn();
    await row('phase', onJump);
    await fireEvent.press(screen.getByText('Phase & targets'));
    await fireEvent.press(screen.getByText('Reports'));
    expect(onJump.mock.calls).toEqual([['phase'], ['reports']]);
  });

  it('marks the section being read, and only that one', async () => {
    await row('reports');
    const selected = screen
      .getAllByRole('button')
      .map((b) => b.props.accessibilityState?.selected ?? false);
    expect(selected).toEqual([false, false, true]);
  });
});
