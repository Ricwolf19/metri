import { Text, View } from 'react-native';

import { useT } from '@/i18n';

import { BADGE_LABEL, BADGE_PILL, BADGE_SHAPE, BADGE_TEXT } from './BadgeRow';

/**
 * Says where a field's value came from: a dot and "From your data" in a small
 * sky pill — `BadgeRow`'s `info` face, a fact, never a selection. A calculator
 * marks each field the lifter's data filled in (the dot is `PrefillNotice`'s
 * legend); `label` names another source (the New food form's "From the label",
 * after a scan). It sits UNDER the field's quick values and hint: it goes with
 * the first edit, and above the control its line would pull the slider or the ±
 * out from under the finger mid-drag.
 */
export const SourceTag = ({ label }: { label?: string } = {}) => {
  const t = useT();
  return (
    <View
      className={`mt-2 flex-row items-center gap-1.5 self-start ${BADGE_SHAPE} ${BADGE_PILL.info}`}
    >
      <View className="h-1.5 w-1.5 rounded-full bg-info" />
      <Text className={`${BADGE_TEXT} ${BADGE_LABEL.info}`}>
        {label ?? t('calc.prefilledField')}
      </Text>
    </View>
  );
};
