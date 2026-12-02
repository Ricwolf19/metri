import { Text, View } from 'react-native';

import { UndoIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { LEAD_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { ACTION_SLOP } from './InboxRow';

/**
 * What a note dismissed during this visit leaves in its place: what went, and
 * Undo. It stays until the inbox closes — never on a timer, which a screen
 * reader could not reach in time — and "Show dismissed" keeps it after that.
 */
export const DismissedRow = ({ title, onUndo }: { title: string; onUndo: () => void }) => {
  const t = useT();
  const { muted } = useTheme();
  return (
    <View className="min-h-11 flex-row items-center gap-3 border-b border-ink-700 py-2">
      <Text className={`min-w-0 flex-1 ${LEAD_TEXT}`}>{t('inbox.dismissedNamed', { title })}</Text>
      <Button
        label={t('inbox.undo')}
        accessibilityLabel={t('inbox.undoNamed', { title })}
        leftIcon={<UndoIcon color={muted} size={15} />}
        variant="ghost"
        size="sm"
        fullWidth={false}
        hitSlop={ACTION_SLOP}
        onPress={onUndo}
      />
    </View>
  );
};
