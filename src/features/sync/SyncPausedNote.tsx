import { Text, View } from 'react-native';

import { PauseIcon } from '@/components/icons';
import { useT, type TranslationKey } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { SYNC_PAUSED } from './paused';

/**
 * "Paused for maintenance", said plainly wherever sync is offered: a pause glyph and
 * a line in the page's secondary tone — information, never an error. Renders nothing
 * once the switch (`paused.ts`) is off, so the surfaces need no change to resume.
 */
export const SyncPausedNote = ({
  textKey = 'sync.pausedNote',
  className,
}: {
  textKey?: TranslationKey;
  className?: string;
}) => {
  const t = useT();
  const { muted } = useTheme();
  if (!SYNC_PAUSED) return null;
  return (
    <View className={['flex-row items-start gap-2', className ?? ''].join(' ')}>
      <View className="mt-0.5">
        <PauseIcon color={muted} size={14} />
      </View>
      <Text className="min-w-0 flex-1 text-sm leading-5 text-ink-300">{t(textKey)}</Text>
    </View>
  );
};
