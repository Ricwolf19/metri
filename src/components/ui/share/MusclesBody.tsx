import { View } from 'react-native';

import type { CardGauge, MusclesCardModel, SessionFormat } from './card-model';
import { PANEL_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { SHARE } from './palette';
import { BandBar, PanelHero } from './PanelParts';

/**
 * The week's sets per muscle, as the Metrics card draws them: each muscle's
 * sets on a bar in its status' fill, the target band framed over every bar,
 * two columns filled down, the most worked first.
 */
export const MusclesBody = ({
  model,
  format,
}: {
  model: MusclesCardModel;
  format: SessionFormat;
}) => {
  const p = PANEL_SIZES[format];
  const rowGap = format === 'story' ? 6 : 4;
  const half = Math.ceil(model.rows.length / 2);
  const columns: CardGauge[][] = [model.rows.slice(0, half), model.rows.slice(half)];
  return (
    <View>
      <PanelHero hero={model.hero} format={format} />
      <View style={{ marginTop: p.sectionGap }} className="flex-row gap-4">
        {columns.map((col, i) => (
          <View key={i} style={{ gap: rowGap }} className="min-w-0 flex-1">
            {col.map((r) => (
              <View key={r.label}>
                <View className="flex-row items-baseline">
                  <CardText
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={[p.line, { color: SHARE.ink }]}
                    className="min-w-0 flex-1 pr-2 font-sans-medium"
                  >
                    {r.label}
                  </CardText>
                  <CardText
                    numberOfLines={1}
                    style={[p.line, { color: SHARE.ink }]}
                    className="shrink-0 font-mono-medium"
                  >
                    {r.value}
                  </CardText>
                </View>
                <BandBar share={r.share} color={r.color} height={p.line.bar} band={model.band} />
              </View>
            ))}
          </View>
        ))}
      </View>
      {model.more ? (
        <CardText numberOfLines={1} style={[p.line, { color: SHARE.muted, marginTop: rowGap + 2 }]}>
          {model.more}
        </CardText>
      ) : null}
    </View>
  );
};
