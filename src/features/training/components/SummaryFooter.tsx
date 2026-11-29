import { View } from 'react-native';

import { ShareIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/**
 * The session summary's fixed bottom bar (`Screen`'s footer): Share, the
 * screen's one lime action, wide and first under the thumb, and Done beside
 * it. Share is offered only when the session has a card to make (`onShare`).
 */
export const SummaryFooter = ({
  onShare,
  onDone,
}: {
  onShare: (() => void) | null;
  onDone: () => void;
}) => {
  const t = useT();
  const { brandContrast } = useTheme();
  return (
    <View className="flex-row gap-3">
      {onShare ? (
        <View className="flex-[2]">
          <Button
            variant="brand"
            size="xl"
            label={t('share.action')}
            leftIcon={<ShareIcon color={brandContrast} size={20} />}
            onPress={onShare}
          />
        </View>
      ) : null}
      <View className="flex-1">
        <Button variant="secondary" size="xl" label={t('common.done')} onPress={onDone} />
      </View>
    </View>
  );
};
