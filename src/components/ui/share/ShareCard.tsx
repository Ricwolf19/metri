import { View, type ViewStyle } from 'react-native';

import { CalcBody } from './CalcBody';
import {
  cardRatio,
  type FramedCardModel,
  type SessionFormat,
  type ShareCardModel,
} from './card-model';
import { CARD_SIZES } from './card-sizes';
import { CardHead } from './CardHead';
import { CardText } from './CardText';
import { DayBody } from './DayBody';
import { FoodWeekBody } from './FoodWeekBody';
import { CARD_WIDTH } from './formats';
import { MusclesBody } from './MusclesBody';
import { SHARE } from './palette';
import { RecordsBody } from './RecordsBody';
import { StickerCard } from './StickerCard';
import { SummaryBody } from './SummaryBody';
import { TrendBody } from './TrendBody';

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

/** The body between a framed card's head and its footer, by what the card is. */
const CardBody = ({ model, format }: { model: FramedCardModel; format: SessionFormat }) => {
  switch (model.look) {
    case 'summary':
      return <SummaryBody model={model} format={format} />;
    case 'records':
      return <RecordsBody model={model} format={format} />;
    case 'calc':
      return <CalcBody model={model} format={format} />;
    case 'day':
      return <DayBody model={model} format={format} />;
    case 'foodWeek':
      return <FoodWeekBody model={model} format={format} />;
    case 'trend':
      return <TrendBody model={model} format={format} />;
    case 'muscles':
      return <MusclesBody model={model} format={format} />;
  }
};

/**
 * The share card (twin of metrifitness.com's OG card): a fixed-size image, always
 * dark — the palette is `SHARE`, never the theme. ONE frame — the mark, a
 * head, a body, the footer — for the session's styles (the summary, the
 * records; the sticker is a transparent card of its own) and the panel cards
 * (a calculator's result, a day and a week of food, a trend, the week's
 * muscles), in two formats. The head and the footer hold their places; the
 * body is centred between them and is the part that shrinks, so nothing ever
 * runs off the card. Render it, then capture it with `useShareCard`.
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
        <CardBody model={model} format={format} />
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
