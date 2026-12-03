import { useRouter } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Text, View } from 'react-native';

import { StarIcon } from '@/components/icons';
import { Button, ClampedText, ScrollArea, Sheet } from '@/components/ui';
import { BODY_TEXT, LABEL_TEXT, LEAD_TEXT, META_TEXT } from '@/components/ui/typography';
import { useAuth } from '@/features/auth/auth-context';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { getSyncLog, subscribeSyncLog } from './log';
import { SYNC_PAUSED } from './paused';
import { SyncPausedNote } from './SyncPausedNote';
import { SyncLineSwatch } from './SyncLine';
import { SYNC_LEGEND } from './sync-signal';

const useSyncLog = () => useSyncExternalStore(subscribeSyncLog, getSyncLog, getSyncLog);

const hhmm = (ts: number): string => {
  const d = new Date(ts);
  return `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`;
};

/**
 * Bottom panel behind the Sync row of the menu's Account & sync sheet: what
 * the tab bar's sync line means plus the last sync movements/errors — the
 * beta-support surface (a tester screenshots this instead of plugging into
 * logcat). Free users get the premium pitch instead.
 * While sync is paused for maintenance (`paused.ts`) Premium reads the pause in
 * words, with the way to the plan (where the export is), and the pitch says so too.
 */
export const SyncPanel = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
  const t = useT();
  const router = useRouter();
  const { isPremium } = useAuth();
  const { brand } = useTheme();
  const log = useSyncLog();
  const openPlan = () => {
    onClose();
    router.push('/plan');
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t('sync.panelTitle')}>
      <ScrollArea inSheet>
        {isPremium && SYNC_PAUSED ? (
          <>
            <SyncPausedNote textKey="sync.pausedBody" />
            <View className="mt-4">
              <Button label={t('plan.title')} variant="secondary" onPress={openPlan} />
            </View>
          </>
        ) : isPremium ? (
          <>
            {/* Legend */}
            <View className="gap-2">
              {SYNC_LEGEND.map(({ tone, key }) => (
                <View key={key} className="flex-row items-center gap-2.5">
                  <SyncLineSwatch tone={tone} />
                  <Text className={`min-w-0 flex-1 ${LEAD_TEXT}`}>{t(key)}</Text>
                </View>
              ))}
            </View>

            {/* Recent activity */}
            <Text className={`mb-2 mt-5 ${LABEL_TEXT}`}>{t('sync.recent')}</Text>
            {log.length === 0 ? (
              <Text className={LEAD_TEXT}>{t('sync.noActivity')}</Text>
            ) : (
              <View>
                {log.slice(0, 10).map((entry) => (
                  <View key={entry.ts} className="flex-row items-start gap-3 py-1.5">
                    <Text className={`font-mono ${META_TEXT}`}>{hhmm(entry.ts)}</Text>
                    <View className="flex-1">
                      <ClampedText
                        lines={2}
                        className={[
                          'font-mono text-xs leading-5',
                          entry.kind === 'error' ? 'text-red-400' : 'text-ink-200',
                        ].join(' ')}
                      >
                        {entry.message}
                      </ClampedText>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          <View className="items-center py-4">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-brand/15">
              <StarIcon color={brand} size={22} />
            </View>
            <Text className={`mt-3 text-center ${BODY_TEXT}`}>{t('sync.freeBody')}</Text>
            <SyncPausedNote className="mt-3 w-full" />
            <View className="mt-4 w-full">
              <Button label={t('plan.title')} variant="brand" onPress={openPlan} />
            </View>
          </View>
        )}
      </ScrollArea>
    </Sheet>
  );
};
