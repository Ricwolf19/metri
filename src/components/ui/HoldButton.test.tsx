import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { renderWithProviders } from '@/test/render';
import { THEME_VARS } from '@/theme/tokens';

import { fillRgba } from './edge-fade';
import { HoldButton, SOFT_EDGE } from './HoldButton';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));

type Gradient = { direction: string; colorStops: { color: string }[] };
type Style = Record<string, unknown>;

const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Style;

/** The first host view whose own style matches. */
const viewWith = (match: (style: Style) => boolean) => {
  const [hit] = screen.container.queryAll((n) => n.type === 'View' && match(flat(n.props.style)));
  return hit;
};

const RED = THEME_VARS['--red-500'];

describe('HoldButton', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  // The fill used to sweep across with a hard vertical edge.
  it("leads its fill with a short ramp in the fill's own colour", async () => {
    await renderWithProviders(<HoldButton label="Delete" onComplete={jest.fn<() => void>()} />);
    const edge = flat(viewWith((s) => !!s.experimental_backgroundImage)?.props.style);
    // At the fill's leading end, ramping from its tint into nothing.
    expect(edge).toMatchObject({ position: 'absolute', right: 0, width: SOFT_EDGE });
    const [ramp] = edge.experimental_backgroundImage as Gradient[];
    expect(ramp.direction).toBe('to right');
    expect(ramp.colorStops[0].color).toBe(fillRgba(RED, 0.3));
    expect(ramp.colorStops.at(-1)?.color).toBe(fillRgba(RED, 0));
    // The solid part is the same colour and stops where the ramp starts.
    expect(viewWith((s) => s.backgroundColor === fillRgba(RED, 0.3))?.props.style).toMatchObject({
      left: 0,
      right: SOFT_EDGE,
    });
    // The track runs the ramp's length past the button, so the solid part
    // still reaches the end as the hold completes.
    expect(viewWith((s) => s.right === -SOFT_EDGE)).toBeTruthy();
  });

  it('keeps the softer tint of a ghost, and the grey of a secondary hold', async () => {
    await renderWithProviders(
      <HoldButton ghost label="Delete" onComplete={jest.fn<() => void>()} />,
    );
    const ghost = flat(viewWith((s) => !!s.experimental_backgroundImage)?.props.style);
    expect((ghost.experimental_backgroundImage as Gradient[])[0].colorStops[0].color).toBe(
      fillRgba(RED, 0.15),
    );
    await renderWithProviders(
      <HoldButton variant="secondary" label="Reset" onComplete={jest.fn<() => void>()} />,
    );
    const grey = flat(viewWith((s) => !!s.experimental_backgroundImage)?.props.style);
    expect((grey.experimental_backgroundImage as Gradient[])[0].colorStops[0].color).toBe(
      fillRgba(THEME_VARS['--ink-600'], 0.6),
    );
  });

  // The edge is paint only: the hold is still its own 900 ms timer.
  it('fires once the hold runs its full time, and not when released before', async () => {
    jest.useFakeTimers();
    const onComplete = jest.fn<() => void>();
    await renderWithProviders(<HoldButton label="Delete" onComplete={onComplete} />);
    const button = screen.getByRole('button', { name: 'Delete' });

    await fireEvent(button, 'pressIn');
    await act(async () => jest.advanceTimersByTime(800));
    await fireEvent(button, 'pressOut');
    await act(async () => jest.advanceTimersByTime(1000));
    expect(onComplete).not.toHaveBeenCalled();

    await fireEvent(button, 'pressIn');
    await act(async () => jest.advanceTimersByTime(900));
    // The loader paints a frame before the action runs.
    await act(async () => jest.advanceTimersByTime(50));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
