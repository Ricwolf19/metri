import { View } from 'react-native';

import { tileRows, type SessionFormat, type ShareMetric } from './card-model';
import { CARD_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { SHARE } from './palette';

type Props = { metrics: ShareMetric[]; format: SessionFormat };

/**
 * The summary card's stats: a tile per number, its label under it — up to
 * three to a row, four two by two (`tileRows`).
 */
export const MetricTiles = ({ metrics, format }: Props) => {
  const { tile } = CARD_SIZES[format];
  return (
    <View style={{ gap: tile.gap }}>
      {tileRows(metrics).map((row) => (
        <View
          key={row.map((m) => m.label).join('|')}
          style={{ gap: tile.gap }}
          className="flex-row"
        >
          {row.map((m) => (
            <View
              key={m.label}
              style={{
                backgroundColor: SHARE.tile,
                borderColor: SHARE.tileBorder,
                paddingHorizontal: tile.paddingHorizontal,
                paddingVertical: tile.paddingVertical,
              }}
              className="min-w-0 flex-1 rounded-field border"
            >
              <CardText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                style={[tile.number, { color: SHARE.ink }]}
                className="font-sans-bold"
              >
                {m.value}
              </CardText>
              <CardText
                numberOfLines={1}
                style={[tile.label, { color: SHARE.dim }]}
                className="mt-0.5 font-mono-medium uppercase tracking-wider"
              >
                {m.label}
              </CardText>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};
