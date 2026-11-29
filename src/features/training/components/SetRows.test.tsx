import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Card } from '@/components/ui';
import { surfaceFill, tintedFill } from '@/components/ui/edge-fade';
import type { SetLog } from '@/db/schema';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { LoggedRow, PendingRow, SkippedRow } from './SetRows';

const logged = (patch: Partial<SetLog> = {}): SetLog => ({
  id: 'set-2',
  workoutLogId: 'log-1',
  exerciseId: 'bench',
  setNumber: 2,
  weightKg: 60,
  reps: 8,
  rpe: null,
  rir: 2,
  isWarmup: false,
  isFailure: false,
  notes: null,
  restBeforeSeconds: null,
  load: null,
  createdAt: new Date(0),
  updatedAt: null,
  ...patch,
});

describe('LoggedRow', () => {
  it('reopens the set from the pencil only, never from a tap on the row', async () => {
    settings.setLocale('en');
    const onEdit = jest.fn();
    await renderWithProviders(
      <LoggedRow
        label="2"
        logged={logged()}
        unit="kg"
        effortMode="rir"

        onEdit={onEdit}
      />,
    );
    // The set summary is read, not pressed: the check disc beside it does nothing.
    expect(screen.queryByRole('button', { name: /Set 2: 60 kg/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Edit set 2' }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    // The delete lives in the correction now, not one hold away on every row.
    expect(screen.queryByRole('button', { name: 'Delete set 2' })).toBeNull();
  });

  // A failure set is stored with RIR 0: the row read "× 8 · RIR 0 · Failure".
  it('writes the effort in the plan notation, failure without its stored RIR 0', async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <LoggedRow
        label="2"
        logged={logged({ rir: 0, isFailure: true })}
        unit="kg"
        effortMode="rir"
      />,
    );
    expect(screen.getByText(/× 8 @ Failure/)).toBeTruthy();
    expect(screen.queryByText(/RIR 0/)).toBeNull();
  });

  it('a reserve reads "@ RIR n"', async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <LoggedRow label="2" logged={logged({ rir: 2 })} unit="kg" effortMode="rir" />,
    );
    expect(screen.getByText(/× 8 @ RIR 2/)).toBeTruthy();
  });

  // Foundations logs effort in plain words: the row reads the band it was picked
  // as, and a set logged on the RIR scale reads as its band too.
  it.each([
    [{ rir: 1 }, 'Hard'],
    [{ rir: 2 }, 'Hard'],
    [{ rir: 3 }, 'Moderate'],
    [{ rir: 5 }, 'Easy'],
    [{ rir: 0, isFailure: true }, 'Failure'],
  ])('simple mode reads %o as "@ %s"', async (patch, word) => {
    settings.setLocale('en');
    await renderWithProviders(
      <LoggedRow label="2" logged={logged(patch)} unit="kg" effortMode="simple" />,
    );
    expect(screen.getByText(new RegExp(`× 8 @ ${word}`))).toBeTruthy();
    expect(screen.queryByText(/RIR/)).toBeNull();
  });

  // Free mode only lifts the requirement: what was logged reads on the RIR scale.
  it('free mode keeps the professional notation', async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <LoggedRow label="2" logged={logged({ rir: 3 })} unit="kg" effortMode="free" />,
    );
    expect(screen.getByText(/× 8 @ RIR 3/)).toBeTruthy();
  });
});

type Gradient = { colorStops: { color: string }[] };

/** The row's line overflows, so its far edge fades: the colour that fade ends in. */
const fadeColour = async (): Promise<string> => {
  const [line] = screen.container.queryAll((n) => n.type === 'RCTScrollView');
  await fireEvent(line, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 40 } },
  });
  await fireEvent(line, 'contentSizeChange', 600, 40);
  const [fade] = screen.container.queryAll(
    (n) => !!StyleSheet.flatten(n.props.style)?.experimental_backgroundImage,
  );
  const [gradient] = StyleSheet.flatten(fade.props.style)
    .experimental_backgroundImage as Gradient[];
  return gradient.colorStops[0].color;
};

const rgba = (fill: string) => `rgba(${fill.split(' ').join(',')},1)`;

// The owner's report: the skipped row's red ended in a dark band — its line
// faded into the card (ink-800) instead of the red laid over it.
describe('a tinted row', () => {
  it('fades a skipped set into its red over the card, not into the card', async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <Card>
        <SkippedRow label="3" text="Skipped · counts as missed" onRestore={jest.fn()} />
      </Card>,
    );
    const red = tintedFill(surfaceFill('raised'), { token: '--red-500', alpha: 0.1 });
    expect(await fadeColour()).toBe(rgba(red));
    expect(await fadeColour()).not.toBe(rgba(surfaceFill('raised')));
  });

  it('fades a pending set into its own dimmed fill', async () => {
    await renderWithProviders(
      <Card>
        <PendingRow label="4" legend="12 reps @ RIR 2" />
      </Card>,
    );
    const pending = tintedFill(surfaceFill('raised'), { token: '--ink-850', alpha: 0.4 });
    expect(await fadeColour()).toBe(rgba(pending));
  });
});
