import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, cleanup, fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { topBarHeight } from '@/components/ui/top-bar-anchor';
import { SettingKeys, settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { ActiveRest } from '../rest-state';
import type { ActiveSession } from '../session-state';
import { ActiveSessionBar, ActiveSessionTabFrame } from './ActiveSessionBar';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPush = jest.fn();
const mockRoute = { name: 'docs/[id]' };
const mockFocus = { focused: true, reduced: false };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush }),
  useRoute: () => mockRoute,
  useIsFocused: () => mockFocus.focused,
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual<typeof import('react')>('react').useEffect(effect, [effect]),
}));
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useReducedMotion: () => mockFocus.reduced,
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

const START = 1_700_000_000_000;

const session = (patch: Partial<ActiveSession> = {}): ActiveSession => ({
  workoutId: 'w1',
  startedAt: START,
  title: 'Training in progress',
  next: {
    slotId: 's2',
    exerciseName: 'Bench press',
    setLabel: 'Set 3/4',
    targetLabel: '',
    weightLabel: '',
  },
  ...patch,
});

const restOf = (endsAt: number, workoutId = 'w1'): ActiveRest => ({
  workoutId,
  slotId: 's2',
  startedAt: START,
  endsAt,
  copy: {
    restingTitle: 'Rest',
    overTitle: 'Rest over',
    skipLabel: 'Skip',
    plus30Label: '+30 s',
    plus60Label: '+1 min',
  },
});

const record = (value: ActiveSession) =>
  storage.set(SettingKeys.activeSession, JSON.stringify(value));
const resting = (value: ActiveRest) => storage.set(SettingKeys.activeRest, JSON.stringify(value));

const bar = () => screen.getByTestId('active-session-bar');

describe('ActiveSessionBar', () => {
  beforeEach(() => {
    settings.setLocale('en');
    storage.remove(SettingKeys.activeSession);
    storage.remove(SettingKeys.activeRest);
    mockRoute.name = 'docs/[id]';
    mockFocus.focused = true;
    mockFocus.reduced = false;
    mockPush.mockClear();
    // 12 min 5 s into the session.
    jest.spyOn(Date, 'now').mockReturnValue(START + 725_000);
  });
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it('draws nothing while no session runs', async () => {
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.queryByTestId('active-session-bar')).toBeNull();
  });

  // Owner's request, 2026-12-03: away from the session, a bar that leads back
  // to it and shows the clock at every moment.
  it('names the set up next and the session’s clock, and leads back to the session', async () => {
    record(session());
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.getByText('Bench press · Set 3/4')).toBeTruthy();
    expect(screen.getByText('12:05')).toBeTruthy();
    expect(bar().props.accessibilityLabel).toBe(
      'Training in progress, Bench press · Set 3/4, Elapsed: 12:05',
    );
    expect(bar().props.accessibilityHint).toBe('Returns to the session');
    // A 44 dp target.
    expect(String(bar().props.className)).toContain('min-h-11');
    await fireEvent.press(bar());
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/training/workout/[id]',
      params: { id: 'w1' },
    });
  });

  it('counts the rest down beside the clock, then the overrun once it is over', async () => {
    record(session());
    resting(restOf(START + 725_000 + 80_000));
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.getByText('1:20')).toBeTruthy();
    expect(bar().props.accessibilityLabel).toContain('Rest: 1:20');

    await act(async () => resting(restOf(START + 725_000 - 12_000)));
    expect(screen.getByText('+0:12')).toBeTruthy();
    expect(bar().props.accessibilityLabel).toContain('Rest over, 0:12 over');
  });

  it('shows no rest that belongs to another session', async () => {
    record(session());
    resting(restOf(START + 800_000, 'w-old'));
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.queryByTestId('active-session-rest')).toBeNull();
  });

  // The clocks tick twice a second: a live region would talk over everything.
  it('never makes its ticking text a live region', async () => {
    record(session());
    resting(restOf(START + 800_000));
    await renderWithProviders(<ActiveSessionBar />);
    for (const text of [screen.getByText('12:05'), screen.getByText('1:15')]) {
      expect(text.props.accessibilityLiveRegion).toBeUndefined();
    }
    expect(bar().props.accessibilityLiveRegion).toBeUndefined();
  });

  // The split comes first, so a glance tells which session runs.
  it('names the split before the set up next', async () => {
    record(session({ day: 'Upper A' }));
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.getByText('Upper A · Bench press · Set 3/4')).toBeTruthy();
    expect(bar().props.accessibilityLabel).toBe(
      'Training in progress, Upper A · Bench press · Set 3/4, Elapsed: 12:05',
    );
  });

  it('says so once every planned set is done, and names the session on an older record', async () => {
    record(session({ next: null }));
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.getByText('All planned sets done')).toBeTruthy();
    await cleanup();

    record(session({ next: undefined }));
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.getByText('Training in progress')).toBeTruthy();
    expect(bar().props.accessibilityLabel).toBe('Training in progress, Elapsed: 12:05');
  });

  // Decoration follows the system's reduced motion, and nothing moves off screen.
  it('breathes its live dot only in focus and without reduced motion', async () => {
    record(session());
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.getByTestId('live-dot-pulsing')).toBeTruthy();
    await cleanup();

    mockFocus.reduced = true;
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.queryByTestId('live-dot-pulsing')).toBeNull();
    expect(screen.getByTestId('live-dot')).toBeTruthy();
    await cleanup();

    mockFocus.reduced = false;
    mockFocus.focused = false;
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.getByTestId('live-dot')).toBeTruthy();
  });

  it('hides on the session itself and on its summary', async () => {
    record(session());
    mockRoute.name = 'training/workout/[id]';
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.queryByTestId('active-session-bar')).toBeNull();
    await cleanup();

    mockRoute.name = 'training/summary/[id]';
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.queryByTestId('active-session-bar')).toBeNull();
  });

  it('comes and goes with the session record', async () => {
    await renderWithProviders(<ActiveSessionBar />);
    expect(screen.queryByTestId('active-session-bar')).toBeNull();
    await act(async () => record(session()));
    expect(bar()).toBeTruthy();
    await act(async () => storage.remove(SettingKeys.activeSession));
    expect(screen.queryByTestId('active-session-bar')).toBeNull();
  });
});

describe('ActiveSessionTabFrame', () => {
  const edgesSeen: (readonly string[])[] = [];
  const renderTab = () =>
    renderWithProviders(
      <ActiveSessionTabFrame>
        {(edges) => {
          edgesSeen.push(edges);
          return <Text>Tab body</Text>;
        }}
      </ActiveSessionTabFrame>,
    );

  beforeEach(() => {
    settings.setLocale('en');
    storage.remove(SettingKeys.activeSession);
    storage.remove(SettingKeys.activeRest);
    edgesSeen.length = 0;
    jest.spyOn(Date, 'now').mockReturnValue(START + 725_000);
  });
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  // No session: the tab is framed exactly as before, its screen padding the status bar.
  it('leaves the status bar to the tab’s screen while no session runs', async () => {
    await renderTab();
    expect(screen.queryByTestId('active-session-bar')).toBeNull();
    expect(edgesSeen.at(-1)).toEqual(['top']);
  });

  it('sets the bar above the content and pads the status bar itself while one runs', async () => {
    record(session());
    await renderTab();
    expect(bar()).toBeTruthy();
    expect(screen.getByText('Tab body')).toBeTruthy();
    expect(edgesSeen.at(-1)).toEqual([]);
  });

  // A toast drops in under the top chrome of the screen in focus: on a tab
  // with a session, under the bar, never over it.
  it('holds the toast anchor at the bar’s height while in focus', async () => {
    record(session());
    const view = await renderTab();
    // The bar has no layout handler of its own: the event reaches the view that measures it.
    await fireEvent(bar(), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 44 } },
    });
    expect(topBarHeight()).toBe(44);
    await view.unmount();
    expect(topBarHeight()).toBe(0);
  });
});
