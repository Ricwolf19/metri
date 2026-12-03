import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, cleanup, fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { DocBody } from './DocBody';
import { REVEAL_CAP_MS, SETTLE_MS } from './reveal';

// No `transitionEnd` here: `Deferred` mounts after its 450 ms fallback.
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ push: jest.fn() }),
}));
// The body fades in unless the system asks for reduced motion.
let mockReduced = false;
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useReducedMotion: () => mockReduced,
}));

const PIECES = ['Opening paragraph.', '## First\n\nIts text.', '## Second\n\nMore text.'];
const LOADING = 'Loading…';

/** A frame at a time: a timer set by a render (each section's `Deferred`) runs in a later step. */
const advance = async (ms: number) => {
  for (let left = ms; left > 0; left -= 16) {
    await act(async () => {
      jest.advanceTimersByTime(Math.min(16, left));
    });
  }
};

/** Every section, shown or not (a hidden one is out of a screen reader's reach). */
const pieces = () => screen.queryAllByTestId(/^doc-piece-/, { includeHiddenElements: true });

const layOut = async (index: number, y = index * 300) =>
  fireEvent(pieces()[index], 'layout', {
    nativeEvent: { layout: { x: 0, y, width: 360, height: 300 } },
  });

const render = (onShownLayout = jest.fn(), onPieceLayout = jest.fn()) =>
  renderWithProviders(
    <DocBody
      pieces={PIECES}
      onPieceLayout={onPieceLayout}
      onShownLayout={onShownLayout}
      footer={<Text>Next guide</Text>}
    />,
  );

describe('DocBody', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockReduced = false;
    jest.useFakeTimers();
  });
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  // Owner's call, 2026-12-03: no watching a long guide draw itself section by section while
  // what follows it moves — a skeleton of the page, then the body whole.
  it('holds a skeleton until every section has laid out and held still, then shows it whole', async () => {
    const onShownLayout = jest.fn();
    const onPieceLayout = jest.fn();
    await render(onShownLayout, onPieceLayout);
    expect(screen.getByLabelText(LOADING)).toBeTruthy();
    expect(pieces()).toHaveLength(0);

    // Mounted after the push, laid out out of sight: neither the sections nor what follows
    // them are shown yet.
    await advance(500);
    expect(pieces()).toHaveLength(PIECES.length);
    expect(screen.queryAllByTestId(/^doc-piece-/)).toHaveLength(0);
    expect(screen.queryByText('Next guide')).toBeNull();

    await layOut(0);
    await layOut(1);
    await advance(SETTLE_MS * 2);
    expect(screen.getByLabelText(LOADING)).toBeTruthy();
    expect(onPieceLayout).toHaveBeenCalledWith(1, { y: 300, height: 300 });

    // The last one in, and a beat with nothing moving: the skeleton goes, the body shows.
    await layOut(2);
    await advance(SETTLE_MS);
    expect(screen.queryByLabelText(LOADING)).toBeNull();
    expect(screen.queryAllByTestId(/^doc-piece-/)).toHaveLength(PIECES.length);
    expect(screen.getByText('Next guide')).toBeTruthy();
    // A short fade lifts off it.
    expect(screen.getByTestId('doc-body-uncover', { includeHiddenElements: true })).toBeTruthy();
    // Its own layout is reported only now, when what it holds can be scrolled to.
    expect(onShownLayout).not.toHaveBeenCalled();
    await fireEvent(screen.getByTestId('doc-body'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 240, width: 360, height: 900 } },
    });
    expect(onShownLayout).toHaveBeenCalledTimes(1);
  });

  // A section whose drawn height differs from its measured one lays out again: that move is
  // what the reader saw, so it restarts the wait.
  it('waits again when a section moves after they are all in', async () => {
    await render();
    await advance(500);
    await layOut(0);
    await layOut(1);
    await layOut(2);
    await advance(SETTLE_MS - 32);
    await layOut(0, 10);
    await advance(SETTLE_MS - 32);
    expect(screen.getByLabelText(LOADING)).toBeTruthy();
    await advance(64);
    expect(screen.queryByLabelText(LOADING)).toBeNull();
  });

  // Forgiving: whatever the phone, nobody waits long behind the skeleton.
  it('shows the body at the cap even if a section never reported its layout', async () => {
    await render();
    await advance(REVEAL_CAP_MS - 16);
    expect(screen.getByLabelText(LOADING)).toBeTruthy();
    await advance(16);
    expect(screen.queryByLabelText(LOADING)).toBeNull();
    expect(screen.getByText('Next guide')).toBeTruthy();
  });

  it('swaps the skeleton for the body with no fade under reduced motion', async () => {
    mockReduced = true;
    await render();
    await advance(500);
    await layOut(0);
    await layOut(1);
    await layOut(2);
    await advance(SETTLE_MS);
    expect(screen.queryByLabelText(LOADING)).toBeNull();
    expect(screen.queryByTestId('doc-body-uncover', { includeHiddenElements: true })).toBeNull();
  });
});
