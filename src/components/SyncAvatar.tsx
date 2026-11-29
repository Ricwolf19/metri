import { useState } from 'react';
import { Pressable } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { SyncPanel } from '@/features/sync/SyncPanel';
import { SYNC_STATE_KEY, SyncRing } from '@/features/sync/SyncRing';
import { useSyncState } from '@/features/sync/useSyncState';
import { useT } from '@/i18n';

import { Avatar } from './ui/Avatar';

/**
 * The avatar in its sync ring — the app's only sync signal — opening the panel
 * that explains it. It lives in a tab's title row (`TabHeader`); nothing when
 * no one is signed in.
 */
export const SyncAvatar = () => {
  const t = useT();
  const { user } = useAuth();
  const syncState = useSyncState();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  // The ring's colour is the only sync signal on screen; its name says the same.
  const label =
    syncState === 'off'
      ? t('topbar.sync')
      : t('topbar.syncState', { state: t(SYNC_STATE_KEY[syncState]) });
  return (
    <>
      <Pressable
        hitSlop={8}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <SyncRing size={28} gap={2}>
          <Avatar uri={user.avatarUri} size={28} />
        </SyncRing>
      </Pressable>
      <SyncPanel visible={open} onClose={() => setOpen(false)} />
    </>
  );
};
