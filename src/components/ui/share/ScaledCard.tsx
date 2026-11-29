import { View } from 'react-native';

type Props = {
  /** The card's own layout size in dp: it is laid out at it and only DRAWN scaled. */
  width: number;
  height: number;
  /** The box the preview must fit. */
  maxWidth: number;
  maxHeight: number;
  children: React.ReactNode;
};

/**
 * A share card's preview: the card keeps its full layout size and is drawn
 * scaled into the box (never above 1). The capture renders the card view
 * itself, not this frame's transform, so the PNG is the whole card however
 * small its preview.
 */
export const ScaledCard = ({ width, height, maxWidth, maxHeight, children }: Props) => {
  const scale = Math.max(0, Math.min(1, maxWidth / width, maxHeight / height));
  return (
    <View
      style={{ width: width * scale, height: height * scale }}
      className="overflow-hidden rounded-card border border-ink-700"
    >
      <View style={{ width, height, transform: [{ scale }], transformOrigin: 'top left' }}>
        {children}
      </View>
    </View>
  );
};
