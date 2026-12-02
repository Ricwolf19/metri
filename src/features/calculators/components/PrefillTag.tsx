import { Text, View } from 'react-native';

import { useT } from '@/i18n';

/**
 * Marks a field that still holds what the lifter's data filled in: the notice's dot
 * (`PrefillNotice`) and "From your data" in a small sky pill — `BadgeRow`'s `info`
 * face, a fact, never a selection. It sits UNDER the field's quick values and hint:
 * it goes with the first edit, and above the control its line would pull the
 * slider or the ± out from under the finger mid-drag.
 */
export const PrefillTag = () => {
  const t = useT();
  return (
    <View className="mt-2 flex-row items-center gap-1.5 self-start rounded-full border border-info/25 bg-info/10 px-2.5 py-1">
      <View className="h-1.5 w-1.5 rounded-full bg-info" />
      <Text className="text-[11px] font-sans-medium text-info">{t('calc.prefilledField')}</Text>
    </View>
  );
};
