import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ReorderRow } from './ReorderRow';

const mockAnnounce = jest.fn();
jest.mock('@/lib/announce', () => ({ announce: (m: string) => mockAnnounce(m) }));
// The drag runs on the UI thread inside the library's list; a row outside one
// only needs the cell's two hooks.
const mockDrag = jest.fn();
jest.mock('react-native-reorderable-list', () => ({
  useReorderableDrag: () => mockDrag,
  useIsActive: () => false,
}));

const Row = ({ index, onMove = jest.fn() }: { index: number; onMove?: () => void }) => (
  <ReorderRow
    title="Bench press"
    subtitle="3 × 8"
    index={index}
    count={3}
    onMove={onMove}
    dragLabel="Drag to reorder"
    onPress={jest.fn()}
  />
);

/** The row's element for a screen reader: the text block, title and subtitle. */
const rowElement = () => screen.getByLabelText('Bench press, 3 × 8');

const actionNames = () =>
  ((rowElement().props.accessibilityActions ?? []) as { name: string }[])
    .map((a) => a.name)
    .filter((name) => name !== 'activate');

const act = (actionName: string) =>
  fireEvent(rowElement(), 'accessibilityAction', { nativeEvent: { actionName } });

// A drag cannot be done with a screen reader: the row carries "Move up" and
// "Move down" as named actions on the same element that opens it.
describe('ReorderRow screen reader moves', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockAnnounce.mockClear();
  });

  it('offers both moves in the middle of the list, labelled', async () => {
    await renderWithProviders(<Row index={1} />);
    expect(actionNames()).toEqual(['moveUp', 'moveDown']);
    const labels = (rowElement().props.accessibilityActions as { label?: string }[]).map(
      (a) => a.label,
    );
    expect(labels).toEqual(expect.arrayContaining(['Move up', 'Move down']));
  });

  it('offers only the move a row at an end can make', async () => {
    const { rerender } = await renderWithProviders(<Row index={0} />);
    expect(actionNames()).toEqual(['moveDown']);
    await rerender(<Row index={2} />);
    expect(actionNames()).toEqual(['moveUp']);
  });

  it('moves the row one place through the list’s reorder and says where it landed', async () => {
    const onMove = jest.fn();
    await renderWithProviders(<Row index={1} onMove={onMove} />);

    await act('moveUp');
    expect(onMove).toHaveBeenLastCalledWith(1, 0);
    expect(mockAnnounce).toHaveBeenLastCalledWith('Now in place 1 of 3');

    await act('moveDown');
    expect(onMove).toHaveBeenLastCalledWith(1, 2);
    expect(mockAnnounce).toHaveBeenLastCalledWith('Now in place 3 of 3');
  });

  it('ignores a move the row does not offer', async () => {
    const onMove = jest.fn();
    await renderWithProviders(<Row index={0} onMove={onMove} />);
    await act('moveUp');
    expect(onMove).not.toHaveBeenCalled();
    expect(mockAnnounce).not.toHaveBeenCalled();
  });

  it('never starts a drag from a screen reader action', async () => {
    await renderWithProviders(<Row index={1} />);
    await act('moveDown');
    expect(mockDrag).not.toHaveBeenCalled();
  });
});
