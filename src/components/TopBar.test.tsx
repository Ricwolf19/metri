import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { TopBar } from './TopBar';
import { IconButton } from './ui/IconButton';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockBack = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ back: mockBack, push: mockPush }),
}));

describe('TopBar', () => {
  beforeEach(() => {
    settings.setLocale('en');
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

  // The avatar and its sync ring live in a tab's title row now; a nested bar
  // keeps back, title and actions only, whatever an older call site passes.
  it('never draws the avatar, even where a call site still asks for it', async () => {
    await renderWithProviders(<TopBar showBack showAvatar title="History" />);
    expect(screen.queryByRole('button', { name: /sync/i })).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
