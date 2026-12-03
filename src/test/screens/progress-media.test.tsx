import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import MediaViewer from '@/app/progress/[id]';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// The photo viewer, with only what it reads stubbed: the lifter, the progress log and the
// lock. Screens live in `src/app`, where Expo Router would read a test file as a route.
const mockDismissTo = jest.fn();
const mockReplace = jest.fn();

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// A screen rendered here is the one in focus: its focus effect runs as a plain effect.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    Redirect: ({ href }: { href: string }) => {
      mockReplace(href);
      return null;
    },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useLocalSearchParams: () => ({ id: 'gone' }),
    useNavigation: () => ({ addListener: () => () => {} }),
    useRouter: () => ({ back: () => {}, push: () => {}, dismissTo: mockDismissTo }),
  };
});
jest.mock('@/lib/telemetry', () => ({ captureError: () => {} }));
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u1', sex: null } }),
}));
jest.mock('@/features/photos/useProgressLog', () => ({
  useProgressLog: () => ({ entries: [] }),
}));
jest.mock('@/features/app-lock/LockGate', () => ({
  LockGate: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/features/photos/components/ClipPlayer', () => ({ ClipPlayer: () => null }));
// The repo and the media module bind the camera's and the video player's native modules at
// import; the viewer never reaches them when its photo is gone.
jest.mock('@/features/photos/photos.repo', () => ({
  deleteMedia: () => {},
  setMediaPose: () => {},
}));
jest.mock('@/features/photos/media', () => ({ mediaUri: () => '' }));

describe('the photo viewer', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // A photo gone from elsewhere (its check-in deleted, a stale link) goes back DOWN to the
  // timeline: a `<Redirect>` replaced and stacked a second timeline over the first.
  it('leaves for the timeline already in the stack when its photo is gone', async () => {
    await renderWithProviders(<MediaViewer />);
    expect(mockDismissTo).toHaveBeenCalledWith('/progress');
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
