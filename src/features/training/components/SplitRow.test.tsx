import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { SplitRow } from './SplitRow';

describe('SplitRow', () => {
  beforeEach(() => settings.setLocale('en'));
  afterEach(async () => {
    await cleanup();
  });

  // Owner's call, 2026-12-01: the 56 dp Play pulled the eye from the split itself;
  // the split up next carries a compact, labelled Start instead.
  it('starts the split up next from its inline Start, and opens it from the row', async () => {
    const onPlay = jest.fn();
    const onOpen = jest.fn();
    await renderWithProviders(
      <SplitRow name="Full body A" label="Mon" emphasis="next" onPlay={onPlay} onOpen={onOpen} />,
    );
    expect(screen.getByText('Start')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Start Full body A' }));
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Full body A' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('holds the Start while another workout is open', async () => {
    const onPlay = jest.fn();
    await renderWithProviders(
      <SplitRow
        name="Full body A"
        label={null}
        emphasis="next"
        disabled
        onPlay={onPlay}
        onOpen={() => {}}
      />,
    );
    const start = screen.getByRole('button', { name: 'Start Full body A' });
    expect(start.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(start);
    expect(onPlay).not.toHaveBeenCalled();
  });

  // The plan's order is what the tab shows: the other splits open their preview,
  // where one can be trained today instead (SplitPreviewSheet).
  it('offers no Start on a split that is not up next', async () => {
    await renderWithProviders(
      <SplitRow name="Full body B" label="Wed" emphasis="other" onOpen={() => {}} />,
    );
    expect(screen.queryByText('Start')).toBeNull();
  });
});
