import { View, type ViewStyle } from 'react-native';

import { cardRatio, type SessionFormat, type ShareCardModel } from './card-model';
import { CARD_SIZES } from './card-sizes';
import { CardHead } from './CardHead';
import { CardText } from './CardText';
import { CARD_WIDTH } from './formats';
import { SHARE } from './palette';
import { RecordsBody } from './RecordsBody';
import { StickerCard } from './StickerCard';
import { SummaryBody } from './SummaryBody';

type Props = {
  model: ShareCardModel;
  /** Story 9:16 or square; the sticker keeps its own shape whatever it says. */
  format: SessionFormat;
  /** The capture target (`useShareCard`): the card view itself, never its preview frame. */
  ref?: React.Ref<View>;
};

const glow = (size: number, color: string, at: ViewStyle): ViewStyle => ({
  position: 'absolute',
  width: size,
  height: size,
  borderRadius: size / 2,
  backgroundColor: color,
  ...at,
});

/**
 * The session share card (twin of metri.info's OG card): a fixed-size image,
 * always dark — the palette is `SHARE`, never the theme — in three styles
 * (`model.look`: the summary, the records, a transparent sticker) and two
 * formats. The head and the footer hold their places; the body is centred
 * between them and is the part that shrinks, so nothing ever runs off the card.
 * Render it, then capture it with `useShareCard`.
 */
export const ShareCard = ({ model, format, ref }: Props) => {
  if (model.look === 'sticker') return <StickerCard ref={ref} model={model} />;
  const s = CARD_SIZES[format];
  const story = format === 'story';
  return (
    <View
      ref={ref}
      collapsable={false}
      style={{
        width: CARD_WIDTH,
        height: CARD_WIDTH * cardRatio(model.look, format),
        backgroundColor: SHARE.bg,
        paddingHorizontal: s.frame.padX,
        paddingTop: s.frame.padTop,
        paddingBottom: s.frame.padBottom,
      }}
      className="overflow-hidden"
    >
      <View
        pointerEvents="none"
        style={
          story
            ? glow(340, SHARE.glow, { right: -140, top: -150 })
            : glow(300, SHARE.glow, { right: -130, top: -170 })
        }
      />
      {story ? (
        <View
          pointerEvents="none"
          style={glow(320, SHARE.glowSoft, { left: -170, bottom: -140 })}
        />
      ) : null}

      <CardHead model={model} format={format} />
      <View style={{ flexGrow: 1, minHeight: s.frame.gap }} />
      <View style={{ flexShrink: 1 }} className="overflow-hidden">
        {model.look === 'summary' ? (
          <SummaryBody model={model} format={format} />
        ) : (
          <RecordsBody model={model} format={format} />
        )}
      </View>
      <View style={{ flexGrow: 1, minHeight: s.frame.gap }} />

      <View className="flex-row items-center gap-2">
        <View style={{ backgroundColor: SHARE.brand, height: 1, width: 16 }} />
        <CardText
          numberOfLines={1}
          style={[s.footer, { color: SHARE.dim }]}
          className="min-w-0 flex-1"
        >
          {model.footer}
        </CardText>
      </View>
    </View>
  );
};
