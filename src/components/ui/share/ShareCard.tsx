import { View, type ViewStyle } from 'react-native';

import { BrandMark } from '../BrandMark';
import {
  cardRatio,
  type RecordsCardModel,
  type SessionFormat,
  type ShareCardModel,
  type SummaryCardModel,
} from './card-model';
import { CARD_SIZES } from './card-sizes';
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

const Head = ({
  model,
  format,
}: {
  model: SummaryCardModel | RecordsCardModel;
  format: SessionFormat;
}) => {
  const s = CARD_SIZES[format];
  const square = format === 'square';
  const brand = (
    <View className="flex-row items-center gap-2">
      <BrandMark size={s.frame.mark} />
      <CardText style={[s.wordmark, { color: SHARE.ink }]} className="font-sans-bold tracking-wide">
        Metri
      </CardText>
    </View>
  );
  const eyebrow = (
    <CardText
      numberOfLines={1}
      style={[s.eyebrow, { color: SHARE.brand }]}
      className={`font-mono-medium uppercase ${square ? 'tracking-[2px]' : 'tracking-[3px]'}`}
    >
      {model.eyebrow}
    </CardText>
  );

  // A square has no room to spare: the eyebrow shares the mark's line, the
  // week the title's.
  if (square) {
    return (
      <View>
        <View className="flex-row items-center justify-between gap-3">
          {brand}
          <View className="min-w-0 shrink">{eyebrow}</View>
        </View>
        <View className="mt-2.5 flex-row items-baseline gap-2">
          <CardText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[s.title, { color: SHARE.ink }]}
            className="min-w-0 shrink font-sans-bold"
          >
            {model.title}
          </CardText>
          {model.subtitle ? (
            <CardText
              numberOfLines={1}
              style={[s.subtitle, { color: SHARE.muted }]}
              className="shrink-0"
            >
              {model.subtitle}
            </CardText>
          ) : null}
        </View>
      </View>
    );
  }
  return (
    <View>
      {brand}
      <View className="mt-6">{eyebrow}</View>
      <CardText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={[s.title, { color: SHARE.ink, marginTop: 6 }]}
        className="font-sans-bold"
      >
        {model.title}
      </CardText>
      {model.subtitle ? (
        <CardText numberOfLines={1} style={[s.subtitle, { color: SHARE.muted, marginTop: 4 }]}>
          {model.subtitle}
        </CardText>
      ) : null}
    </View>
  );
};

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

      <Head model={model} format={format} />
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
