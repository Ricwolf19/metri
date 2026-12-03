import { View } from 'react-native';

import type { FoodWeekCardModel, SessionFormat } from './card-model';
import { PANEL_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { SHARE } from './palette';
import { GaugeTiles, PanelHero } from './PanelParts';

/** Enough dashes to cross the widest plot; the row spaces them evenly. */
const DASHES = 36;

/** The goal across the bars, dashed (as the reports draw it): a mark, not a colour. */
const GoalLine = ({ top }: { top: number }) => (
  <View
    pointerEvents="none"
    style={{ position: 'absolute', left: 0, right: 0, top, height: 2 }}
    className="flex-row justify-between overflow-hidden"
  >
    {Array.from({ length: DASHES }, (_, i) => (
      <View key={i} style={{ width: 5, height: 2, backgroundColor: SHARE.line }} />
    ))}
  </View>
);

/**
 * A week of food: the daily average leads, each day's calories stand as a bar
 * with the goal dashed across them (an unlogged day is a stub: unknown, never
 * zero), and the macros' averages close it.
 */
export const FoodWeekBody = ({
  model,
  format,
}: {
  model: FoodWeekCardModel;
  format: SessionFormat;
}) => {
  const p = PANEL_SIZES[format];
  const height = p.chart.height;
  return (
    <View>
      <PanelHero hero={model.hero} format={format} />
      <View style={{ marginTop: p.sectionGap }}>
        <View style={{ height }} className="flex-row items-end gap-1.5">
          {model.days.map((d, i) => (
            <View key={`${i}-${d.label}`} style={{ height }} className="flex-1 justify-end">
              <View
                style={{
                  height: d.share == null ? 3 : Math.max(3, d.share * height),
                  backgroundColor: d.share == null ? SHARE.track : SHARE.brand,
                  borderTopLeftRadius: 4,
                  borderTopRightRadius: 4,
                }}
              />
            </View>
          ))}
          {model.goal != null ? <GoalLine top={Math.round((1 - model.goal) * height)} /> : null}
        </View>
        <View style={{ marginTop: 4 }} className="flex-row gap-1.5">
          {model.days.map((d, i) => (
            <CardText
              key={`${i}-${d.label}`}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[p.chart.axis, { color: d.share == null ? SHARE.dim : SHARE.muted }]}
              className="flex-1 text-center font-mono-medium"
            >
              {d.label}
            </CardText>
          ))}
        </View>
      </View>
      <View style={{ marginTop: p.sectionGap }}>
        <GaugeTiles gauges={model.gauges} format={format} />
      </View>
    </View>
  );
};
