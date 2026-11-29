import type { View } from 'react-native';

import {
  CARD_WIDTH,
  cardRatio,
  ScaledCard,
  ShareCard,
  type SessionFormat,
  type ShareCardModel,
} from '@/components/ui';

type Props = {
  model: ShareCardModel;
  format: SessionFormat;
  /** The box the card is drawn into. */
  maxWidth: number;
  maxHeight: number;
  /** The capture target (`useShareCard`): only the card that is shared carries it. */
  ref?: React.Ref<View>;
};

/**
 * A session card drawn into a box: laid out at its own size and only drawn
 * scaled (`ScaledCard`), a sticker over the checkerboard that never reaches its
 * PNG. The summary's preview and every page of the composer draw it, so what is
 * previewed is what leaves.
 */
export const ScaledShareCard = ({ model, format, maxWidth, maxHeight, ref }: Props) => (
  <ScaledCard
    width={CARD_WIDTH}
    height={CARD_WIDTH * cardRatio(model.look, format)}
    maxWidth={maxWidth}
    maxHeight={maxHeight}
    transparent={model.look === 'sticker'}
  >
    <ShareCard ref={ref} model={model} format={format} />
  </ScaledCard>
);
