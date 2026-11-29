import { View, type TextStyle } from 'react-native';

import { BrandMark } from '../BrandMark';
import { STICKER_RATIO, tileRows, type StickerCardModel } from './card-model';
import { CardText } from './CardText';
import { CARD_WIDTH } from './formats';
import { SHARE } from './palette';

/** Every word carries a shadow: the photo under it may be bright or dark. */
const LIFT: TextStyle = {
  textShadowColor: SHARE.shadow,
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 6,
};

/**
 * The session's stats with NO background: the PNG keeps its transparency, so
 * the lifter lays it over their own photo in a story. Its own shape, whatever
 * the format; nothing behind the words but their shadow.
 */
export const StickerCard = ({ model, ref }: { model: StickerCardModel; ref?: React.Ref<View> }) => (
  <View
    ref={ref}
    collapsable={false}
    style={{ width: CARD_WIDTH, height: CARD_WIDTH * STICKER_RATIO, padding: 20 }}
    className="justify-between"
  >
    <View>
      <View className="flex-row items-center gap-2">
        <BrandMark size={24} />
        <CardText style={[LIFT, { color: SHARE.ink }]} className="text-[15px] font-sans-bold">
          Metri
        </CardText>
      </View>
      <CardText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={[LIFT, { color: SHARE.ink, fontSize: 24, lineHeight: 30 }]}
        className="mt-3 font-sans-bold"
      >
        {model.title}
      </CardText>
      {model.subtitle ? (
        <CardText
          numberOfLines={1}
          style={[LIFT, { color: SHARE.line, fontSize: 13, lineHeight: 18 }]}
        >
          {model.subtitle}
        </CardText>
      ) : null}
    </View>

    <View className="gap-3">
      {tileRows(model.metrics).map((row) => (
        <View key={row.map((m) => m.label).join('|')} className="flex-row gap-4">
          {row.map((m) => (
            <View key={m.label} className="min-w-0 flex-1">
              <CardText
                numberOfLines={1}
                style={[LIFT, { color: SHARE.brand, fontSize: 10, lineHeight: 14 }]}
                className="font-mono-medium uppercase tracking-[2px]"
              >
                {m.label}
              </CardText>
              <CardText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                style={[LIFT, { color: SHARE.ink, fontSize: 28, lineHeight: 34 }]}
                className="font-sans-bold"
              >
                {m.value}
              </CardText>
            </View>
          ))}
        </View>
      ))}
    </View>
  </View>
);
