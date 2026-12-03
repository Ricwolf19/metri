import { View } from 'react-native';

/**
 * The first steps' progress for the eye, under "Getting started" and its
 * "3 of 7 done": a lime bar a screen reader skips, since it has the words.
 */
export const StartBar = ({ done, total }: { done: number; total: number }) => {
  const share = total > 0 ? done / total : 0;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="mb-3 h-1.5 overflow-hidden rounded-full bg-ink-800"
    >
      <View className="h-full rounded-full bg-lime-400" style={{ width: `${share * 100}%` }} />
    </View>
  );
};
