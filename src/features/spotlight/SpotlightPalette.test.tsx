import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { SpotlightSources } from './search';
import { SpotlightPalette } from './SpotlightPalette';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

const sources: SpotlightSources = {
  actions: [
    { id: 'food', kind: 'action', title: 'Log food', href: '/food/add' },
    { id: 'water', kind: 'action', title: 'Log water', href: '/(tabs)/nutrition' },
  ],
  screens: [{ id: 'metrics', kind: 'screen', title: 'Metrics', href: '/(tabs)/metrics' }],
  exercises: [
    {
      id: 'stretch',
      kind: 'exercise',
      title: 'Estiramiento de isquios',
      href: { pathname: '/training/exercise/[id]', params: { id: 'stretch' } },
    },
  ],
  docs: [],
  calculators: [
    {
      id: 'onerm',
      kind: 'calculator',
      title: '1RM',
      href: { pathname: '/calculators/[id]', params: { id: 'onerm' } },
    },
  ],
};

const onPick = jest.fn();
const show = (recent: string[] = []) =>
  renderWithProviders(
    <SpotlightPalette visible sources={sources} recent={recent} onPick={onPick} />,
  );
const field = () => screen.getByLabelText('Search metri…');

describe('SpotlightPalette', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // A plain list of rows (not chips): a glyph, a name and, under it, its kind.
  it('opens on the last picks and the quick actions, each row saying what it is', async () => {
    await show(['screen:metrics']);
    const headers = screen.getAllByRole('header').map((h) => h.props.children);
    expect(headers).toEqual(['Recent', 'Quick actions']);
    expect(screen.getByRole('button', { name: /Metrics.*Screen/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Log food.*Action/ })).toBeTruthy();
    expect(screen.getByText(/pull down and let go/)).toBeTruthy();
  });

  // The field sits at the bottom, under the list, in the thumb's reach.
  it('keeps the search field under the list', async () => {
    await show();
    const tree = JSON.stringify(screen.toJSON());
    expect(tree.indexOf('Log water')).toBeLessThan(tree.indexOf('Search metri…'));
  });

  it('follows what is typed after a short rest, accents and case folded', async () => {
    await show();
    // The first letter lands at once (`useDebounced`); what follows waits for
    // the typing to rest, not every keystroke.
    await fireEvent.changeText(field(), 'x');
    await fireEvent.changeText(field(), 'ESTIRAMIENTO');
    expect(screen.queryByText('Estiramiento de isquios')).toBeNull();
    await waitFor(() => expect(screen.getByText('Estiramiento de isquios')).toBeTruthy());
    expect(screen.getAllByRole('header').map((h) => h.props.children)).toEqual(['Exercises']);
    expect(screen.queryByText('Log food')).toBeNull();
  });

  it('says when nothing matches', async () => {
    await show();
    await fireEvent.changeText(field(), 'zzzz');
    await waitFor(() => expect(screen.getByText('Nothing matches.')).toBeTruthy());
  });

  it('clears the search with its x, back to the suggestions', async () => {
    await show();
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    await fireEvent.changeText(field(), '1rm');
    await waitFor(() => expect(screen.getByText('1RM')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
    expect(field().props.value).toBe('');
    expect(screen.getByText('Log food')).toBeTruthy();
  });

  it('opens a row on a tap, and the first result on the keyboard’s search key', async () => {
    await show();
    await fireEvent.press(screen.getByRole('button', { name: /Log water/ }));
    expect(onPick).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'water' }));
    await fireEvent.changeText(field(), 'metr');
    await waitFor(() => expect(screen.getByText('Metrics')).toBeTruthy());
    await fireEvent(field(), 'submitEditing');
    expect(onPick).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'metrics' }));
  });

  // The list follows a debounced query: a quick "squ" + Search opened a hit for
  // "s", the letter the list still answered. The key reads the field itself.
  it('opens the first result for what the field holds, before the list catches up', async () => {
    await show();
    await fireEvent.changeText(field(), 'x');
    await fireEvent.changeText(field(), 'metr');
    // The list still answers "x" (nothing matches it) …
    expect(screen.getByText('Nothing matches.')).toBeTruthy();
    // … but the search key opens the first hit for "metr".
    await fireEvent(field(), 'submitEditing');
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'metrics' }));
  });
});
