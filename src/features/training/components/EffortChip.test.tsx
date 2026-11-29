import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import type { EffortMode } from '@/db/schema';
import type { Locale } from '@/i18n';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { BAND_EFFORT, NO_EFFORT } from '../effort-mode';
import type { Effort } from '../workout-drafts';
import { EFFORT_CHIP_WIDTH, EffortChip } from './EffortChip';

const chip = async (effort: Effort | null, effortMode: EffortMode, wantsEffort = true) => {
  await renderWithProviders(
    <EffortChip
      effort={effort}
      wantsEffort={wantsEffort}
      effortMode={effortMode}
      onPress={jest.fn()}
    />,
  );
  return screen.getByRole('button');
};

const widthOf = (el: { props: { style?: unknown } }) =>
  ((StyleSheet.flatten(el.props.style as never) ?? {}) as Record<string, unknown>).width;

/** How many of simple mode's three bars are lit. */
const litBars = () =>
  screen
    .getByTestId('effort-bars')
    .children.filter(
      (bar) => typeof bar !== 'string' && String(bar.props.className).includes('bg-brand'),
    ).length;

describe('EffortChip', () => {
  beforeEach(() => settings.setLocale('en'));

  // The ± pairs share what the chip leaves: a chip sized by its words squeezed
  // them every time the pick changed.
  it('keeps one width in every mode, state and language', async () => {
    const states: [EffortMode, Effort | null][] = [
      ['rir', null],
      ['rir', { rir: 2, failure: false }],
      ['rir', { rir: 5, failure: false }],
      ['rir', BAND_EFFORT.failure],
      ['simple', null],
      ['simple', BAND_EFFORT.hard],
      ['simple', BAND_EFFORT.moderate],
      ['simple', BAND_EFFORT.easy],
      ['simple', BAND_EFFORT.failure],
      ['free', null],
      ['free', NO_EFFORT],
      ['free', { rir: 3, failure: false }],
    ];
    for (const locale of ['en', 'es'] as Locale[]) {
      settings.setLocale(locale);
      for (const [mode, effort] of states) {
        const button = await chip(effort, mode);
        expect(widthOf(button)).toBe(EFFORT_CHIP_WIDTH);
        // As tall as the ± pairs: 44 dp at least, at any font scale it allows.
        expect(String(button.props.className)).toContain('min-h-11');
      }
    }
  });

  it('professional mode: the RIR legend over the number, the flame alone for failure', async () => {
    await chip(null, 'rir');
    expect(screen.getByText('RIR')).toBeTruthy();
    expect(screen.getByText('–')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Effort: not set' })).toBeTruthy();

    await chip({ rir: 2, failure: false }, 'rir');
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Effort: 2 in reserve' })).toBeTruthy();

    await chip({ rir: 5, failure: false }, 'rir');
    expect(screen.getByText('5+')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Effort: 5+ in reserve' })).toBeTruthy();

    await chip(BAND_EFFORT.failure, 'rir');
    expect(screen.getByTestId('effort-failure')).toBeTruthy();
    // No word beside the flame: "Failure"/"Al fallo" widened the chip.
    expect(screen.queryByText(/Failure/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Effort: Failure' })).toBeTruthy();
    expect(String(screen.getByRole('button').props.className)).toContain('bg-red-500/15');
  });

  it('simple mode: the effort legend over one to three bars', async () => {
    await chip(BAND_EFFORT.easy, 'simple');
    expect(screen.getByText('Effort')).toBeTruthy();
    expect(litBars()).toBe(1);
    expect(screen.getByRole('button', { name: 'Effort: Easy' })).toBeTruthy();

    await chip(BAND_EFFORT.moderate, 'simple');
    expect(litBars()).toBe(2);

    await chip(BAND_EFFORT.hard, 'simple');
    expect(litBars()).toBe(3);
    // A set picked on the professional scale reads as its band too.
    await chip({ rir: 2, failure: false }, 'simple');
    expect(litBars()).toBe(3);

    await chip(BAND_EFFORT.failure, 'simple');
    expect(screen.getByTestId('effort-failure')).toBeTruthy();
    expect(screen.queryByTestId('effort-bars')).toBeNull();

    await chip(null, 'simple');
    expect(screen.getByText('–')).toBeTruthy();
  });

  it('shrinks the Spanish legend to fit rather than widening the chip', async () => {
    settings.setLocale('es');
    await chip(null, 'simple');
    const legend = screen.getByText('Esfuerzo');
    expect(legend.props.adjustsFontSizeToFit).toBe(true);
    expect(legend.props.numberOfLines).toBe(1);
    expect(legend.props.maxFontSizeMultiplier).toBe(CONTROL_FONT_SCALE);
    expect(screen.getByRole('button', { name: 'Esfuerzo: sin indicar' })).toBeTruthy();
  });

  // Free mode stores "No effort" like no pick at all; the chip still tells them apart.
  it('free mode: a deliberate "No effort" reads apart from no pick', async () => {
    await chip(null, 'free', false);
    expect(screen.getByText('–')).toBeTruthy();
    expect(screen.queryByTestId('effort-none')).toBeNull();
    expect(screen.getByRole('button', { name: 'Effort: not set' })).toBeTruthy();

    await chip(NO_EFFORT, 'free', false);
    expect(screen.getByTestId('effort-none')).toBeTruthy();
    expect(screen.queryByText('–')).toBeNull();
    expect(screen.getByRole('button', { name: 'Effort: none for this set' })).toBeTruthy();
    expect(String(screen.getByRole('button').props.className)).toContain('border-brand/40');

    await chip({ rir: 3, failure: false }, 'free');
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('keeps the number at the control font scale', async () => {
    await chip({ rir: 4, failure: false }, 'rir');
    expect(screen.getByText('4').props.maxFontSizeMultiplier).toBe(CONTROL_FONT_SCALE);
    expect(screen.getByText('RIR').props.maxFontSizeMultiplier).toBe(CONTROL_FONT_SCALE);
  });
});
