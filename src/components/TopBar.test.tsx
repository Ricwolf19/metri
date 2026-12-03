import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { SettingKeys, settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { TopBar } from './TopBar';
import { IconButton } from './ui/IconButton';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockBack = jest.fn();
const mockPush = jest.fn();
const mockRoute = { name: 'docs/[id]' };
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ back: mockBack, push: mockPush }),
  useRoute: () => mockRoute,
  useIsFocused: () => true,
}));

describe('TopBar', () => {
  beforeEach(() => {
    settings.setLocale('en');
    storage.remove(SettingKeys.activeSession);
    mockRoute.name = 'docs/[id]';
    jest.clearAllMocks();
  });

  // A nested screen's title is the bar's: two lines before an ellipsis, so a
  // long doc or exercise name still reads, and the bar stays one line otherwise.
  it('names the page in the bar, up to two lines, with a one-line subtitle', async () => {
    await renderWithProviders(<TopBar showBack title="Pause squat" subtitle="Week 3" />);
    const title = screen.getByRole('header');
    expect(title.props.children).toBe('Pause squat');
    expect(title.props.numberOfLines).toBe(2);
    expect(screen.getByText('Week 3').props.numberOfLines).toBe(1);
  });

  // The session's split name is read at a glance over the work area: one line
  // that scrolls sideways, never a second line that grows the bar.
  it('keeps a scrolling title on one line, still the page’s header', async () => {
    await renderWithProviders(
      <TopBar showBack titleScroll title="Upper body A — heavy pressing day" subtitle="Week 2" />,
    );
    const title = screen.getByRole('header');
    expect(title.props.children).toBe('Upper body A — heavy pressing day');
    expect(title.props.numberOfLines).toBe(1);
    let inRow = false;
    for (let node = title.parent; node; node = node.parent)
      inRow ||= node.props.horizontal === true;
    expect(inRow).toBe(true);
  });

  // Owner's report, 2026-12-03 (the session summary): whatever the bar holds
  // keeps 7 dp from the status bar above and the hairline below, while the
  // back target gives back what it takes beyond that, so a one-line bar stays 48 dp.
  it('keeps its content clear of both edges, its back target inside that room', async () => {
    await renderWithProviders(<TopBar showBack title="Session summary" />);
    const [bar] = screen.container.queryAll(
      (n) => typeof n.type === 'string' && String(n.props.className).includes('min-h-12'),
    );
    expect(String(bar?.props.className)).toContain('py-2');
    const back = screen.getByRole('button', { name: 'Go back' });
    expect(String(back.props.className)).toContain('-my-1.5');
  });

  it('carries the session bar under it while a session runs, but not on the session', async () => {
    storage.set(
      SettingKeys.activeSession,
      JSON.stringify({ workoutId: 'w1', startedAt: Date.now(), title: 'Training in progress' }),
    );
    await renderWithProviders(<TopBar showBack title="Pause squat" />);
    expect(screen.getByTestId('active-session-bar')).toBeTruthy();

    mockRoute.name = 'training/workout/[id]';
    await renderWithProviders(<TopBar showBack title="Upper A" />);
    expect(screen.queryByTestId('active-session-bar')).toBeNull();
  });

  it('goes back from a 44 dp target, or through the screen’s own way out', async () => {
    await renderWithProviders(<TopBar showBack title="Settings" />);
    const back = screen.getByRole('button', { name: 'Go back' });
    expect(String(back.props.className)).toContain('h-11 w-11');
    await fireEvent.press(back);
    expect(mockBack).toHaveBeenCalledTimes(1);

    const onBack = jest.fn();
    await renderWithProviders(<TopBar showBack onBack={onBack} title="Summary" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('carries the screen’s actions at its end, the guide first', async () => {
    const finish = jest.fn();
    await renderWithProviders(
      <TopBar
        showBack
        title="Upper A"
        docId="one-rep-max"
        right={<IconButton icon={null} onPress={finish} accessibilityLabel="Finish workout" />}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'How to use' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/docs/[id]',
      params: { id: 'one-rep-max' },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Finish workout' }));
    expect(finish).toHaveBeenCalledTimes(1);
  });

  // No avatar and no sync control here: the profile is the menu's Settings and
  // sync's glance is the line over the tab bar (`SyncLine`); a nested bar keeps
  // back, title and actions only.
  it('never draws the avatar', async () => {
    await renderWithProviders(<TopBar showBack title="History" />);
    expect(screen.queryByRole('button', { name: /sync/i })).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
