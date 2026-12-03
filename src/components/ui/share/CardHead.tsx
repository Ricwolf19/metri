import { View } from 'react-native';

import { BrandMark } from '../BrandMark';
import type { FramedCardModel, SessionFormat } from './card-model';
import { CARD_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { SHARE } from './palette';

type Props = {
  model: FramedCardModel;
  format: SessionFormat;
};

/**
 * A framed card's head: the mark, the eyebrow, the title (the split, the
 * calculator, the day) and its subtitle. A story stacks them; a square has no
 * room to spare, so the eyebrow shares the mark's line and the subtitle the
 * title's.
 */
export const CardHead = ({ model, format }: Props) => {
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
