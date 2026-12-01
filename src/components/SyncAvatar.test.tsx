import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';

import { setSyncState } from '@/features/sync/status';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { SyncAvatar } from './SyncAvatar';

jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { avatarUri: null } }),
}));
// The panel is a sheet of its own; here only the button that opens it matters.
jest.mock('@/features/sync/SyncPanel', () => ({ SyncPanel: () => null }));
// The photo-less avatar is an SVG, which Jest has no transformer for.
jest.mock('./ui/Avatar', () => ({ Avatar: () => null }));

describe('SyncAvatar', () => {
  beforeEach(() => {
    settings.setLocale('en');
    setSyncState('off');
  });

  // Owner's call, 2026-12-01: while sync is paused the ring is neutral, and its
  // name says why rather than "last sync failed".
  it('names the paused ring for what it is', async () => {
    await renderWithProviders(<SyncAvatar />);
    await act(() => setSyncState('paused'));
    expect(
      screen.getByRole('button', { name: 'Sync status: paused for maintenance' }),
    ).toBeTruthy();
  });
});
