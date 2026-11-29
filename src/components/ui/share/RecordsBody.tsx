import { View } from 'react-native';

import type { RecordsCardModel, SessionFormat } from './card-model';
import { CARD_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { SHARE } from './palette';

type Props = { model: RecordsCardModel; format: SessionFormat };

/**
 * The records style's body: one tile per record — the full exercise name on
 * its own line (clamped, never squeezed beside a number), then the record set
 * and its reason in words, the summary's own.
 */
export const RecordsBody = ({ model, format }: Props) => {
  const { record } = CARD_SIZES[format];
  return (
    <View style={{ gap: record.gap }}>
      {model.records.map((r, i) => (
        <View
          key={`${i}-${r.name}`}
          style={{
            backgroundColor: SHARE.tile,
            borderColor: SHARE.tileBorder,
            paddingHorizontal: record.paddingHorizontal,
            paddingVertical: record.paddingVertical,
          }}
          className="flex-row rounded-field border"
        >
          <CardText style={[record.name, { color: SHARE.brand, width: record.name.fontSize + 4 }]}>
            ★
          </CardText>
          <View className="min-w-0 flex-1">
            <CardText
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[record.name, { color: SHARE.ink }]}
              className="font-sans-bold"
            >
              {r.name}
            </CardText>
            <CardText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[record.line, { color: SHARE.brand, marginTop: 2 }]}
              className="font-sans-medium"
            >
              <CardText style={{ color: SHARE.ink }} className="font-mono-medium">
                {r.set}
              </CardText>
              {`  ·  ${r.reason}`}
            </CardText>
          </View>
        </View>
      ))}
      {model.more ? (
        <CardText numberOfLines={1} style={[record.more, { color: SHARE.line }]} className="mt-1">
          {model.more}
        </CardText>
      ) : null}
    </View>
  );
};
