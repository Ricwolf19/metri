import { View } from 'react-native';

import { Skeleton } from '@/components/ui';

import { RAIL_WIDTH, RailLine } from './Rail';

/**
 * What holds the page while the first window is read (`Deferred`): the lead,
 * the chips and a few cards on the rail, in the app's one loading look.
 */
export const TimelineSkeleton = () => (
  <View className="flex-1 px-5 pt-2" accessibilityElementsHidden>
    <Skeleton className="h-10 w-full" />
    <Skeleton className="mt-3 h-8 w-4/5 rounded-full" />
    <Skeleton className="mt-8 h-6 w-2/5" />
    {[0, 1, 2, 3].map((i) => (
      <View key={i} className="flex-row pt-3">
        <View style={{ width: RAIL_WIDTH }} className="items-center">
          <RailLine />
          <View className="h-6 w-6 rounded-full bg-ink-800" />
        </View>
        <Skeleton className="h-20 flex-1" />
      </View>
    ))}
  </View>
);
