import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { SettingKeys, settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { START_STEPS, startTasks, type StartStep } from '../start';
import { deleteItems, markMessagesRead, saveInbox } from '../store';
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
jest.mock('@/lib/open-external', () => ({ openExternal: jest.fn() }));
const mockAnnounce = jest.fn();
jest.mock('@/lib/announce', () => ({ announce: (text: string) => mockAnnounce(text) }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The gesture handler's native module is not registered under Jest (the sheet's handle).
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);

const TODAY = '2026-12-02';
const ROADMAP: InboxMessage = { id: 'roadmap', date: TODAY, rule: 'roadmap' };
const LAPSE: InboxMessage = {
  id: 'not-training:w',
  date: TODAY,
  rule: 'not-training',
  days: 5,
  plannedToday: true,
};

/**
 * A device with the roadmap note, the newest news unseen and the first steps
 * as `done` says (the profile and the program by default).
 */
const seed = (done: StartStep[] = ['profile', 'program'], deleted: string[] = []) => {
  storage.clearAll();
  settings.setLocale('en');
  saveInbox('u1', TODAY, [ROADMAP], startTasks(new Set(done)));
  deleteItems(deleted);
};

/** A set-up lifter: every step done, so the notes stand alone. */
const seedNotes = (notes: InboxMessage[] = [ROADMAP, LAPSE]) => {
  storage.clearAll();
  settings.setLocale('en');
  saveInbox('u1', TODAY, notes, startTasks(new Set(START_STEPS)));
};

const bell = () => screen.getByRole('button', { name: /^Inbox/ });

const openInbox = async () => {
  await fireEvent.press(bell());
  expect(screen.getByRole('header', { name: 'Inbox' })).toBeTruthy();
};

const press = async (name: string | RegExp) =>
  fireEvent.press(screen.getByRole('button', { name }));

const header = (name: string) => screen.queryByRole('header', { name });

describe('the inbox', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    seed();
  });

  it('heads the first steps with how far along, each done one checked off in words', async () => {
    await renderWithProviders(<InboxBell />);
    // Five steps to do, the roadmap note and the newest news.
    expect(bell().props.accessibilityLabel).toBe('Inbox, 7 unread');
    await openInbox();
    expect(header('Getting started')).toBeTruthy();
    expect(screen.getByText('2 of 7 done')).toBeTruthy();
    expect(header('Unread')).toBeTruthy();
    // Done is said, never shown by colour alone, and a done step has nothing left to read.
    expect(
      screen.getByRole('button', { name: /^Step 1 · Done\. Fill in your profile\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open: Fill in your profile' })).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Mark "Fill in your profile" as read' }),
    ).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete "Fill in your profile"' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /^Unread\. Step 3\. Log your first workout\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Do it: Log your first workout' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Mark "Log your first workout" as read' }),
    ).toBeTruthy();
  });

  it('does a step from its button: there it goes, and the step stops counting', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Do it: Log your first workout');
    // A tab is switched to, never pushed.
    expect(mockNavigate).toHaveBeenCalledWith('/(tabs)/training');
    expect(bell().props.accessibilityLabel).toBe('Inbox, 6 unread');
    // Read, not done: still listed, no longer unread.
    await openInbox();
    expect(screen.getByRole('button', { name: /^Step 3\. Log your first workout\./ })).toBeTruthy();
    // A screen is pushed.
    await press('Do it: Start a nutrition phase');
    expect(mockPush).toHaveBeenCalledWith('/body/goal');
  });

  it('moves a note from Unread to Read with its double check, and back with the envelope', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    expect(header('Read')).toBeNull();
    await press('Mark "Find your next step" as read');
    expect(mockAnnounce).toHaveBeenLastCalledWith('Marked as read.');
    expect(bell().props.accessibilityLabel).toBe('Inbox, 6 unread');
    // The only note was unread: Unread goes, Read holds it, no longer said unread.
    expect(header('Unread')).toBeNull();
    expect(header('Read')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^News · .*Find your next step/ })).toBeTruthy();
    await press('Mark "Find your next step" as unread');
    expect(mockAnnounce).toHaveBeenLastCalledWith('Marked as unread.');
    expect(bell().props.accessibilityLabel).toBe('Inbox, 7 unread');
    expect(header('Read')).toBeNull();
    expect(
      screen.getByRole('button', { name: /^Unread\. News · .*Find your next step/ }),
    ).toBeTruthy();
  });

  it('leaves an Undo where a deleted step was, which brings it back', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Delete "Log your first food"');
    expect(mockAnnounce).toHaveBeenLastCalledWith('Moved to Deleted.');
    expect(screen.getByText('Deleted: Log your first food')).toBeTruthy();
    expect(screen.getByText('2 of 6 done')).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 6 unread');
    // Deleted counts it at once, folded.
    expect(header('Deleted')).toBeTruthy();
    await press('Undo: bring back "Log your first food"');
    expect(screen.queryByText('Deleted: Log your first food')).toBeNull();
    expect(header('Deleted')).toBeNull();
    expect(
      screen.getByRole('button', { name: /^Unread\. Step 6\. Log your first food\./ }),
    ).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 7 unread');
  });

  it('keeps what was deleted under Deleted, folded, each with Restore', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Delete "Find your next step"');
    // Off to a step: the inbox closes.
    await press('Do it: Log your first workout');
    // A new visit: the Undo is gone with the last one, the note is out of the list.
    await openInbox();
    expect(screen.queryByText('Deleted: Find your next step')).toBeNull();
    expect(screen.queryByRole('button', { name: /News · .*Find your next step/ })).toBeNull();
    expect(header('Deleted')).toBeTruthy();
    // Folded: the heading and its count, no row.
    expect(screen.queryByLabelText(/Find your next step/)).toBeNull();
    await press('Show deleted');
    expect(screen.getByRole('button', { name: 'Hide deleted' }).props.accessibilityState).toEqual(
      expect.objectContaining({ expanded: true }),
    );
    // What it is and when it went.
    expect(screen.getByLabelText(/^News · Deleted .*Find your next step/)).toBeTruthy();
    await press('Restore "Find your next step"');
    expect(mockAnnounce).toHaveBeenLastCalledWith('Restored.');
    expect(
      screen.getByRole('button', { name: /^Unread\. News · .*Find your next step/ }),
    ).toBeTruthy();
    expect(header('Deleted')).toBeNull();
  });

  it('drops the first steps once nothing listed is left to do', async () => {
    seed(
      START_STEPS.filter((step) => step !== 'photo'),
      ['start:photo'],
    );
    await renderWithProviders(<InboxBell />);
    await openInbox();
    expect(header('Getting started')).toBeNull();
    // The step put away is still there to bring back.
    await press('Show deleted');
    expect(
      screen.getByRole('button', { name: 'Restore "Take your first progress photo"' }),
    ).toBeTruthy();
  });
});

describe('the sections', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    seedNotes();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('counts each section on its badge, marks all read, then deletes all read', async () => {
    markMessagesRead(['roadmap']);
    await renderWithProviders(<InboxBell />);
    await openInbox();
    expect(header('Unread')).toBeTruthy();
    expect(header('Read')).toBeTruthy();
    // One each: the lapse unread, the roadmap read.
    expect(screen.getAllByText('1')).toHaveLength(2);

    await press('Mark all as read');
    expect(mockAnnounce).toHaveBeenLastCalledWith('All marked as read.');
    expect(header('Unread')).toBeNull();
    expect(screen.getByText('2')).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 1 unread');

    await press('Delete all read');
    expect(mockAnnounce).toHaveBeenLastCalledWith('Read items moved to Deleted.');
    expect(header('Read')).toBeNull();
    // A bulk delete leaves no Undo rows behind: both wait under Deleted.
    expect(screen.queryByText(/^Deleted: /)).toBeNull();
    expect(header('Deleted')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText(/^Nothing needs you right now/)).toBeTruthy();
  });

  it('clears Deleted for good with a hold, and what went never comes back', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Delete "Find your next step"');
    await press('Show deleted');
    jest.useFakeTimers();
    const clear = screen.getByRole('button', { name: 'Clear everything deleted, for good' });
    await fireEvent(clear, 'pressIn');
    await act(async () => jest.advanceTimersByTime(950));
    jest.useRealTimers();
    expect(mockAnnounce).toHaveBeenLastCalledWith('Cleared for good.');
    expect(header('Deleted')).toBeNull();
    // Its Undo would bring back nothing: it went with it.
    expect(screen.queryByText('Deleted: Find your next step')).toBeNull();
    // Worked out again, the note stays gone.
    saveInbox('u1', TODAY, [ROADMAP, LAPSE], startTasks(new Set(START_STEPS)));
    expect(screen.queryByLabelText(/Find your next step/)).toBeNull();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 2 unread');
  });

  // `inbox.dismissed` held bare ids before 2026-12-03: they read as deleted, undated.
  it('reads the deleted ids an older build wrote', async () => {
    storage.set(SettingKeys.inboxDismissed, JSON.stringify(['roadmap']));
    await renderWithProviders(<InboxBell />);
    // The lapse and the newest news.
    expect(bell().props.accessibilityLabel).toBe('Inbox, 2 unread');
    await openInbox();
    await press('Show deleted');
    // No date to tell: the note's own meta.
    expect(screen.getByLabelText(/^News · (?!Deleted).*Find your next step/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Restore "Find your next step"' })).toBeTruthy();
  });
});

describe("what's new", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    seedNotes([]);
  });

  // No longer seen by being looked at: "Mark as unread" could never hold.
  it('stays unread until marked, and goes back with the envelope', async () => {
    await renderWithProviders(<InboxBell />);
    expect(bell().props.accessibilityLabel).toBe('Inbox, 1 unread');
    // Nothing unread in Messages: it opens on the news.
    await openInbox();
    expect(screen.getByLabelText(/^New\. .*Your inbox/)).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 1 unread');
    await press('Mark "Your inbox" as read');
    expect(bell().props.accessibilityLabel).toBe('Inbox');
    expect(header('Unread')).toBeNull();
    expect(screen.getByLabelText(/^(?!New\.).*\. Your inbox\. /)).toBeTruthy();
    await press('Mark "Your inbox" as unread');
    expect(bell().props.accessibilityLabel).toBe('Inbox, 1 unread');
    expect(screen.getByLabelText(/^New\. .*Your inbox/)).toBeTruthy();
  });

  it('deletes a piece of news apart from the notes, and restores it', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Delete "Your inbox"');
    expect(screen.getByText('Deleted: Your inbox')).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox');
    await press('Show deleted');
    await press('Restore "Your inbox"');
    expect(screen.queryByText('Deleted: Your inbox')).toBeNull();
    expect(screen.getByLabelText(/^New\. .*Your inbox/)).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 1 unread');
  });
});
