import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { EmptyState } from './EmptyState';
import { Stat, StatRow } from './Stat';
import { HINT_TEXT, LABEL_TEXT, VALUE_TEXT } from './typography';

const classes = (node: { props: Record<string, unknown> } | null | undefined): string[] =>
  String(node?.props.className ?? '').split(' ');

// Owner's call, 2026-12-02: grey is for secondary data, and a stat's name or an
// empty widget's "what unlocks this" is read, never dimmed past it.
describe('the text roles on Stat and EmptyState', () => {
  it('names a stat in the label role and draws its value brighter and heavier', async () => {
    await renderWithProviders(
      <Stat label="Sessions" value="12" unit="wk" note="2 more than last week" />,
    );
    expect(classes(screen.getByText('Sessions'))).toEqual(
      expect.arrayContaining(LABEL_TEXT.split(' ')),
    );
    expect(classes(screen.getByText('12'))).toEqual(expect.arrayContaining(VALUE_TEXT.split(' ')));
    // The note is a sentence: read, never the meta or faint ink.
    const note = classes(screen.getByText('2 more than last week'));
    expect(note).not.toContain('text-ink-400');
    expect(note).not.toContain('text-ink-500');
  });

  it('says what unlocks an empty widget as a hint, never in the faint ink', async () => {
    await renderWithProviders(<EmptyState hint="Log 2 more sessions to see this." />);
    const hint = classes(screen.getByText('Log 2 more sessions to see this.'));
    expect(hint).toEqual(expect.arrayContaining(HINT_TEXT.split(' ')));
    expect(hint).not.toContain('text-ink-500');
  });
});

// Owner's report, 2026-12-03: on Health Connect, and in Spanish at a large font scale, the
// names and values of neighbouring stats ran into one line where a row was a bare flex-row.
describe('a row of stats', () => {
  it('keeps a gap between its columns, whatever the caller adds', async () => {
    await renderWithProviders(
      <StatRow testID="row" className="mt-4">
        <Stat label="Steps" value="4.2k" />
        <Stat label="Active" value="512" unit="kcal" />
      </StatRow>,
    );
    expect(classes(screen.getByTestId('row'))).toEqual(
      expect.arrayContaining(['flex-row', 'gap-3', 'mt-4']),
    );
  });

  it('shrinks a long value to fit its column rather than cutting the number', async () => {
    await renderWithProviders(<Stat label="Volume" value="12,345.5" unit="kg" />);
    const value = screen.getByText('12,345.5');
    expect(value.props.adjustsFontSizeToFit).toBe(true);
    expect(value.props.numberOfLines).toBe(1);
  });
});
