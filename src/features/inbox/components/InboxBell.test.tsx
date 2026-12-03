import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { handleInboxOpen, saveInbox } from '../store';
import type { InboxMessage } from '../types';
import { InboxBell } from './InboxBell';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush, navigate: mockNavigate, replace: jest.fn() }),
}));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
const mockOpenExternal = jest.fn();
jest.mock('@/lib/open-external', () => ({
  openExternal: (url: string) => mockOpenExternal(url),
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The gesture handler's native module is not registered under Jest (the sheet's handle).
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);

const TODAY = '2026-12-02';
const NOTES: InboxMessage[] = [
  { id: 'not-training:w', date: TODAY, rule: 'not-training', days: 5, plannedToday: true },
  { id: 'roadmap', date: TODAY, rule: 'roadmap' },
];

/** A fresh device: no marks, the notes worked out, the newest news unseen. */
const seed = (notes: InboxMessage[] = NOTES) => {
  storage.clearAll();
  settings.setLocale('en');
  saveInbox('u1', TODAY, notes);
};

const bell = () => screen.getByRole('button', { name: /^Inbox/ });

const openInbox = async () => {
  await fireEvent.press(bell());
  expect(screen.getByRole('header', { name: 'Inbox' })).toBeTruthy();
};

describe('the inbox bell', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    seed();
  });

  // Two notes and the one piece of news a first look shows: drawn AND spoken.
  it('counts what is unread on its badge and in its name', async () => {
    await renderWithProviders(<InboxBell />);
    expect(bell().props.accessibilityLabel).toBe('Inbox, 3 unread');
    // Drawn for the eye; a screen reader hears it in the bell's name instead.
    expect(screen.getByText('3', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('3')).toBeNull();
  });

  // Each segment's Unread carries its own "Mark all as read".
  it('is a plain bell once everything is read', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await fireEvent.press(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(bell().props.accessibilityLabel).toBe('Inbox, 1 unread');
    await fireEvent.press(screen.getByText("What's new (1)"));
    await fireEvent.press(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(bell().props.accessibilityLabel).toBe('Inbox');
    expect(screen.queryByText('3', { includeHiddenElements: true })).toBeNull();
  });

  it('works the notes out afresh as it opens', async () => {
    const onOpen = jest.fn();
    const release = handleInboxOpen(onOpen);
    await renderWithProviders(<InboxBell />);
    await fireEvent.press(bell());
    expect(onOpen).toHaveBeenCalledTimes(1);
    release();
  });

  it('opens on the notes, each marked unread in words, and a tap goes where it says', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    expect(screen.getByText('Messages (2)')).toBeTruthy();
    expect(screen.getByText("What's new (1)")).toBeTruthy();
    const note = screen.getByRole('button', {
      name: /^Unread\. Reminder · .*5 days without training/,
    });
    await fireEvent.press(note);
    // A tab is switched to, never pushed.
    expect(mockNavigate).toHaveBeenCalledWith('/(tabs)/training');
    expect(mockPush).not.toHaveBeenCalled();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 2 unread');
  });

  it("opens metrifitness.com's page in the browser, the inbox still there", async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await fireEvent.press(
      screen.getByRole('button', { name: /^Unread\. News · .*Find your next step/ }),
    );
    expect(mockOpenExternal).toHaveBeenCalledWith('https://metrifitness.com/roadmap');
    expect(screen.getByRole('header', { name: 'Inbox' })).toBeTruthy();
  });

  it('puts a note in Deleted with its bin', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete "Find your next step"' }));
    expect(screen.queryByText('Find your next step')).toBeNull();
    expect(screen.getByText('Deleted: Find your next step')).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 2 unread');
  });

  // Looking is not reading (owner's call, 2026-12-03): an item is read once opened or marked.
  it("keeps what's new unread while it is only looked at", async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await fireEvent.press(screen.getByText("What's new (1)"));
    expect(bell().props.accessibilityLabel).toBe('Inbox, 3 unread');
    // Nowhere to go: it reads, it is no button.
    expect(screen.getByLabelText(/^New\. .*Your inbox/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'See every release' })).toBeTruthy();
  });

  // With no note unread it opens on the news; the notes say what they are for.
  it('says what it is for while there is nothing to say', async () => {
    seed([]);
    await renderWithProviders(<InboxBell />);
    await openInbox();
    expect(screen.getByText('Your inbox')).toBeTruthy();
    await fireEvent.press(screen.getByText('Messages'));
    expect(screen.getByText(/^Nothing needs you right now/)).toBeTruthy();
  });
});
