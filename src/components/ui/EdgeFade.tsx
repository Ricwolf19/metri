import { View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import {
  fadeDepth,
  fadeOpacity,
  fadeStyle,
  surfaceFill,
  type FadeEdge,
  type Surface,
} from './edge-fade';
import { useFill } from './surface';

type Props = {
  edge: FadeEdge;
  surface?: Surface;
} & (
  | {
      /**
       * How much content is still hidden past this edge (`edgeRoom`): the fade
       * is clear at 0 and whole once a fade's depth is left (`fadeOpacity`). A
       * number from a scroller that re-renders as it scrolls (`ScrollRow`).
       */
      room: number;
      covered?: never;
    }
  | {
      /** The same room kept on the UI thread (`makeEdgeTracker`, `ScrollArea`). */
      room: SharedValue<number>;
      /**
       * For a bottom fade: how much of the scroller's bottom something opaque
       * covers right now, on the UI thread — the keyboard over a sheet list
       * that runs through the sheet's bottom safe area (`ScrollArea`). The fade
       * rides up by it, so the list still dissolves right at the keyboard, not
       * cut there.
       */
      covered?: SharedValue<number>;
    }
);

/**
 * A soft gradient over one edge of a scroller, in the colour of the surface
 * behind it: the content dissolves there, which says "more this way" without
 * an icon taking room or a tap target the lifter would aim for. Drawn by the
 * New Architecture's native `experimental_backgroundImage` (no SVG, no extra
 * dependency). Its opacity follows the scroll — the room left towards its edge,
 * clear once the edge is reached — and nothing else: no timer, no animation of
 * its own (a riding one also follows the keyboard). Never touchable, and an
 * empty view a screen reader passes over.
 */
export const EdgeFade = ({ edge, surface, room, covered }: Props) => {
  const declared = useFill();
  const style = fadeStyle(surface ? surfaceFill(surface) : declared, edge);
  const depth = fadeDepth(edge);
  return typeof room === 'number' ? (
    <View pointerEvents="none" style={[style, { opacity: fadeOpacity(room, depth) }]} />
  ) : (
    <LiveFade style={style} room={room} depth={depth} covered={covered} />
  );
};

/**
 * The fade mapped on the UI thread from its room, moved off what covers its
 * edge: opacity and a transform, so it costs no layout and no render.
 */
const LiveFade = ({
  style,
  room,
  depth,
  covered,
}: {
  style: ViewStyle;
  room: SharedValue<number>;
  depth: number;
  covered?: SharedValue<number>;
}) => {
  const live = useAnimatedStyle(() => ({
    opacity: fadeOpacity(room.value, depth),
    transform: [{ translateY: covered ? -covered.value : 0 }],
  }));
  return <Animated.View pointerEvents="none" style={[style, live]} />;
};
