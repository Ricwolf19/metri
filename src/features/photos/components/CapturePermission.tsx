import type { PermissionResponse } from 'expo-camera';
import { Linking, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { BODY_TEXT, CARD_TITLE } from '@/components/ui/typography';
import { keepUnlockedWhile } from '@/features/app-lock/lock';
import { useT } from '@/i18n';

/**
 * What the camera frame shows without camera access: why metri wants it, and
 * the one way forward — ask again while the OS still allows it, else its
 * settings page.
 */
export const CapturePermission = ({
  permission,
  request,
}: {
  permission: PermissionResponse;
  request: () => Promise<PermissionResponse>;
}) => {
  const t = useT();
  const canAsk = permission.canAskAgain;
  return (
    <View className="flex-1 justify-center p-5">
      <Text className={CARD_TITLE}>{t('capture.permTitle')}</Text>
      <Text className={`mt-1 ${BODY_TEXT}`}>{t('capture.permBody')}</Text>
      <View className="mt-4">
        <Button
          label={t(canAsk ? 'capture.permAllow' : 'capture.permSettings')}
          variant="brand"
          onPress={() => void (canAsk ? keepUnlockedWhile(request) : Linking.openSettings())}
        />
      </View>
    </View>
  );
};
