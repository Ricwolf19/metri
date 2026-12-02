import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { START_STEPS, startTasks, type StartStep } from '../start';
import { dismissMessage, saveInbox } from '../store';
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

/**
 * A device with the roadmap note, the newest news unseen and the first steps
 * as `done` says (the profile and the program by default).
 */
const seed = (done: StartStep[] = ['profile', 'program'], dismissed: string[] = []) => {
  storage.clearAll();
  settings.setLocale('en');
  saveInbox('u1', TODAY, [ROADMAP], startTasks(new Set(done)));
  for (const id of dismissed) dismissMessage(id);
};

const bell = () => screen.getByRole('button', { name: /^Inbox/ });

const openInbox = async () => {
  await fireEvent.press(bell());
  expect(screen.getByRole('header', { name: 'Inbox' })).toBeTruthy();
};

const press = async (name: string | RegExp) =>
  fireEvent.press(screen.getByRole('button', { name }));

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
    expect(screen.getByRole('header', { name: 'Getting started · 2 of 7 done' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Notes' })).toBeTruthy();
    // Done is said, never shown by colour alone, and a done step only opens.
    expect(
      screen.getByRole('button', { name: /^Step 1 · Done\. Fill in your profile\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open: Fill in your profile' })).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Mark "Fill in your profile" as read' }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: /^Unread\. Step 3\. Log your first workout\./ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Do it: Log your first workout' })).toBeTruthy();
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

  it('marks a note read and unread again', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Mark "Find your next step" as read');
    expect(bell().props.accessibilityLabel).toBe('Inbox, 6 unread');
    expect(screen.getByRole('button', { name: /^News · .*Find your next step/ })).toBeTruthy();
    await press('Mark "Find your next step" as unread');
    expect(bell().props.accessibilityLabel).toBe('Inbox, 7 unread');
    expect(
      screen.getByRole('button', { name: /^Unread\. News · .*Find your next step/ }),
    ).toBeTruthy();
  });

  it('leaves an Undo where a dismissed step was, which brings it back', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Dismiss "Log your first food"');
    expect(screen.getByText('Dismissed: Log your first food')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Getting started · 2 of 6 done' })).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 6 unread');
    await press('Undo: bring back "Log your first food"');
    expect(screen.queryByText('Dismissed: Log your first food')).toBeNull();
    expect(
      screen.getByRole('button', { name: /^Unread\. Step 6\. Log your first food\./ }),
    ).toBeTruthy();
    expect(bell().props.accessibilityLabel).toBe('Inbox, 7 unread');
  });

  it('shows what was dismissed again, each with Restore', async () => {
    await renderWithProviders(<InboxBell />);
    await openInbox();
    await press('Dismiss "Find your next step"');
    // Off to a step: the inbox closes.
    await press('Do it: Log your first workout');
    // A new visit: the Undo is gone with the last one, the note is out of the list.
    await openInbox();
    expect(screen.queryByText('Dismissed: Find your next step')).toBeNull();
    expect(screen.queryByRole('button', { name: /News · .*Find your next step/ })).toBeNull();
    await press('Show dismissed (1)');
    expect(screen.getByRole('header', { name: 'Dismissed' })).toBeTruthy();
    expect(screen.getByLabelText(/^News · .*Find your next step/)).toBeTruthy();
    await press('Restore "Find your next step"');
    expect(
      screen.getByRole('button', { name: /^Unread\. News · .*Find your next step/ }),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Show dismissed/ })).toBeNull();
  });

  it('drops the first steps once nothing listed is left to do', async () => {
    seed(
      START_STEPS.filter((step) => step !== 'photo'),
      ['start:photo'],
    );
    await renderWithProviders(<InboxBell />);
    await openInbox();
    expect(screen.queryByRole('header', { name: /^Getting started/ })).toBeNull();
    expect(screen.queryByRole('header', { name: 'Notes' })).toBeNull();
    // The step put away is still there to bring back.
    await press('Show dismissed (1)');
    expect(
      screen.getByRole('button', { name: 'Restore "Take your first progress photo"' }),
    ).toBeTruthy();
  });
});
