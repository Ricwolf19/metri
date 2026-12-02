import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { anySheetOpen, BlockingOverlay, useDialog, useToast } from '@/components/ui';
import { useLiveQuery } from '@/db/useLiveQuery';
import { nextAnnouncement } from '@/features/announcements/AnnouncementModal';
import { useAuth } from '@/features/auth/auth-context';
import { downloadPageUrl } from '@/features/beta/links';
import { premiumIntroDue } from '@/features/premium/PremiumIntroModal';
import { activeWorkoutQuery } from '@/features/training/session.repo';
import { useI18n } from '@/i18n';
import { openExternal } from '@/lib/open-external';
import { settings } from '@/lib/storage';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { applyOtaUpdate, usePendingUpdateId } from '../ota';
import { updatePrompt, type UpdatePromptInput } from '../update-prompt';

type Props = {
  userId: string;
  /** The version a new APK brings (an account's release check saw the runtime change), else null. */
  apkVersion: string | null;
};

// Anything but the background is the foreground: the state a launch reads may
// still be 'unknown' (iOS), and no change event follows to correct it.
const inForeground = (state: AppStateStatus | null): boolean => state !== 'background';

/**
 * Home in front of the lifter: its screen focused (no other tab, no nested
 * screen pushed over it) and the app in the foreground. Each return to either
 * is an arrival, and an arrival is when an update is offered.
 */
const useInFront = (): boolean => {
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(() => inForeground(AppState.currentState));
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(inForeground(state)));
    return () => sub.remove();
  }, []);
  return focused && active;
};

/**
 * The one-time popup that offers an update when the app opens (owner's call,
 * 2026-12-02), mounted on Home beside the announcement and the Premium intro.
 * A downloaded OTA update offers a restart to every install; a release that
 * needs a new APK offers the download page to accounts (only they run the
 * release check). It speaks only on a calm Home — in front, no workout open,
 * nothing else up — and each update is offered once (`update-prompt.ts`); a
 * blocked moment waits for the next foreground or Home focus. "Later" leaves
 * the Home card as the reminder. Draws nothing but the restart's wait.
 */
export const UpdatePrompt = ({ userId, apkVersion }: Props) => {
  const { t, locale } = useI18n();
  const dialog = useDialog();
  const toast = useToast();
  const { user, hasServerAccount, isPremium } = useAuth();
  const blocking = useBlockingTask<'restart'>();
  const inFront = useInFront();
  const pendingUpdateId = usePendingUpdateId();
  // Deps: the user resolves after mount (`useLiveQuery`'s rule). An open log is
  // a session under way, stale or not: the tabs layout owns that moment.
  const { data: openSessions } = useLiveQuery(activeWorkoutQuery(userId), [userId]);
  const sessionOpen = openSessions.length > 0;

  const restart = async () => {
    if (!(await applyOtaUpdate())) toast.error(t('release.restartFailed'));
  };

  // What else is up is read as the moment comes, not re-rendered on: a dialog
  // or a sheet opened since is reason enough to wait for the next arrival.
  const offer = useEffectEvent(
    (
      moment: Pick<UpdatePromptInput, 'inFront' | 'sessionOpen' | 'pendingUpdateId' | 'apkVersion'>,
    ) => {
      const prompt = updatePrompt({
        ...moment,
        modalOpen:
          dialog.isOpen() ||
          anySheetOpen() ||
          nextAnnouncement() !== null ||
          premiumIntroDue({ signedIn: !!user, hasServerAccount, isPremium }),
        promptedUpdateId: settings.getUpdatePrompted(),
        promptedApkVersion: settings.getApkPrompted(),
      });
      if (!prompt) return;
      // Recorded as it shows: shown once is once, whatever the answer.
      if (prompt.kind === 'ota') {
        settings.setUpdatePrompted(prompt.updateId);
        dialog.confirm({
          title: t('release.readyTitle'),
          message: t('release.promptOtaBody'),
          confirmLabel: t('release.restartNow'),
          cancelLabel: t('release.later'),
          onConfirm: () => blocking.start('restart', restart),
        });
        return;
      }
      settings.setApkPrompted(prompt.version);
      dialog.confirm({
        title: t('release.promptApkTitle', { version: prompt.version }),
        message: t('release.promptApkBody'),
        confirmLabel: t('release.promptDownload'),
        cancelLabel: t('release.later'),
        onConfirm: () => openExternal(downloadPageUrl(locale)),
      });
    },
  );

  useEffect(() => {
    offer({ inFront, sessionOpen, pendingUpdateId, apkVersion });
  }, [inFront, sessionOpen, pendingUpdateId, apkVersion]);

  return (
    <BlockingOverlay
      visible={blocking.busy !== null}
      label={t('release.restarting')}
      onShow={blocking.onShow}
    />
  );
};
