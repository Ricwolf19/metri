import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { rowPlanOf, type SetSuggestion } from '../set-suggestion';
import { ActiveSetRow } from './ActiveSetRow';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));

const row = (extra: Partial<React.ComponentProps<typeof ActiveSetRow>> = {}) => (
  <ActiveSetRow
    label="SET 2"
    legend="12 REPS @ RIR 2"
    draft={{ weight: '', reps: '', effort: null }}
    unit="kg"
    onChange={jest.fn()}
    onConfirm={jest.fn()}
    {...extra}
  />
);

describe('ActiveSetRow', () => {
  // The header names the target; a grey "0" or "12" in an empty field read as typed.
  it('leaves empty fields empty: no placeholder', async () => {
    settings.setLocale('en');
    await renderWithProviders(row());
    expect(screen.getByLabelText('Weight (kg)').props.placeholder).toBeUndefined();
    expect(screen.getByLabelText('Reps').props.placeholder).toBeUndefined();
  });

  // A hold on the bare glyph was too small a target: a tap asks (the card's dialog).
  it('a correction offers its delete as a tap, and the live row does not', async () => {
    settings.setLocale('en');
    const onDelete = jest.fn();
    await renderWithProviders(row({ onDelete, deleteLabel: 'Delete set 2' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete set 2' }));
    expect(onDelete).toHaveBeenCalledTimes(1);

    await renderWithProviders(row({ onSkip: jest.fn() }));
    expect(screen.queryByRole('button', { name: 'Delete set 2' })).toBeNull();
  });
});

describe('the suggestion line', () => {
  const plan = rowPlanOf({ sets: 4, reps: 8, rirMin: 2, rirMax: 2 });
  const hint = (suggestion: SetSuggestion, mode: 'rir' | 'simple' = 'rir') => ({
    suggestion,
    row: plan,
    mode,
  });
  type Hint = Extract<SetSuggestion, { kind: 'load' | 'reps' }>;
  const load = (over: Partial<Hint> = {}): Hint => ({
    kind: 'load',
    weightKg: 62.5,
    reps: 8,
    basis: 'today',
    fromSet: 1,
    rough: false,
    ...over,
  });
  const useButton = () => screen.queryByRole('button', { name: /Fills the set/ });

  it('reads the hint and where it comes from; Use fills the weight and the reps, never the effort', async () => {
    settings.setLocale('en');
    const onChange = jest.fn();
    await renderWithProviders(row({ onChange, suggestion: hint(load()) }));
    expect(screen.getByText('≈ 62.5 kg × 8 @ RIR 2 · from set 1 today')).toBeTruthy();
    const use = screen.getByRole('button', {
      name: 'Suggested: ≈ 62.5 kg × 8 @ RIR 2, from set 1 today. Fills the set.',
    });
    expect(screen.getByText('Use')).toBeTruthy();
    await fireEvent.press(use);
    expect(onChange).toHaveBeenCalledTimes(1);
    const [patch] = onChange.mock.calls[0] as [Record<string, unknown>];
    expect(patch).toEqual({ weight: '62.5', reps: '8', side: undefined });
    expect(Object.keys(patch)).not.toContain('effort');
  });

  it.each<[string, SetSuggestion, string]>([
    ['history', load({ basis: 'history', fromSet: null }), 'from your recent sessions'],
    ['as last time', load({ basis: 'asLastTime', fromSet: null }), 'as last time'],
    ['a same-weight cue', load({ basis: 'cue' }), 'same weight as set 1'],
    ['a rough estimate', load({ basis: 'history', rough: true }), 'rough estimate'],
  ])('names its basis: %s', async (_label, suggestion, basis) => {
    settings.setLocale('en');
    await renderWithProviders(row({ suggestion: hint(suggestion) }));
    expect(screen.getByText(`≈ 62.5 kg × 8 @ RIR 2 · ${basis}`)).toBeTruthy();
  });

  it('reads a simple session in bands, and body weight in reps', async () => {
    settings.setLocale('en');
    await renderWithProviders(row({ suggestion: hint(load(), 'simple') }));
    expect(screen.getByText('≈ 62.5 kg × 8 @ Hard · from set 1 today')).toBeTruthy();
    await renderWithProviders(
      row({ suggestion: hint(load({ kind: 'reps', weightKg: 0, reps: 9 })) }),
    );
    expect(screen.getByText('≈ 9 reps @ RIR 2 · from set 1 today')).toBeTruthy();
  });

  it.each<[string, SetSuggestion, RegExp]>([
    [
      'no history',
      { kind: 'firstTime', aboutReps: 11 },
      /^No history yet: start with a weight you could lift about 11 times$/,
    ],
    ['body weight, no history', { kind: 'firstTimeReps' }, /^No history yet: do the reps/],
    ['no max for a %1RM row', { kind: 'needsMax' }, /^No estimated max yet/],
    [
      'only old history',
      { kind: 'stale', at: new Date(2026, 5, 3).getTime(), weightKg: 80, reps: 8 },
      /^Last time .+: 80 kg × 8\. Start lighter\.$/,
    ],
  ])('says how to start, with nothing to fill: %s', async (_label, suggestion, text) => {
    settings.setLocale('en');
    await renderWithProviders(row({ suggestion: hint(suggestion) }));
    expect(screen.getByText(text)).toBeTruthy();
    expect(useButton()).toBeNull();
  });

  it('a row without one — a correction — has no line', async () => {
    settings.setLocale('en');
    await renderWithProviders(row({ onDelete: jest.fn(), deleteLabel: 'Delete set 2' }));
    expect(screen.queryByText(/≈/)).toBeNull();
    expect(useButton()).toBeNull();
  });
});
