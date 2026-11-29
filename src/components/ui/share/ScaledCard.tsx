import { View } from 'react-native';

import { Checkerboard } from './Checkerboard';

type Props = {
  /** The card's own layout size in dp: it is laid out at it and only DRAWN scaled. */
  width: number;
  height: number;
  /** The box the preview must fit. */
  maxWidth: number;
  maxHeight: number;
  /** A card with no background (the sticker) is previewed over a checkerboard. */
  transparent?: boolean;
  children: React.ReactNode;
};

/**
 * A share card's preview: the card keeps its full layout size and is drawn
 * scaled into the box (never above 1). The capture renders the card view
 * itself, not this frame's transform, so the PNG is the whole card however
 * small its preview — and the checkerboard behind a sticker is never in it.
 */
export const ScaledCard = ({
  width,
  height,
  maxWidth,
  maxHeight,
  transparent,
  children,
}: Props) => {
  const scale = Math.max(0, Math.min(1, maxWidth / width, maxHeight / height));
  return (
    <View
      style={{ width: width * scale, height: height * scale }}
      className="overflow-hidden rounded-card border border-ink-700"
    >
      {transparent ? <Checkerboard /> : null}
      <View style={{ width, height, transform: [{ scale }], transformOrigin: 'top left' }}>
        {children}
      </View>
    </View>
  );
};
