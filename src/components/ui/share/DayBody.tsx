import { View } from 'react-native';

import type { DayCardModel, SessionFormat } from './card-model';
import { PANEL_SIZES } from './card-sizes';
import { SHARE } from './palette';
import { BlockLabel, CardBar, GaugeLines, GaugeTiles, PanelHero } from './PanelParts';

/**
 * A day of food: the calories against the target (with their bar in a
 * story), protein, carbs, fat and water as gauges in their series colours,
 * then the meals eaten with their calories — one column in a story, two in a
 * square.
 */
export const DayBody = ({ model, format }: { model: DayCardModel; format: SessionFormat }) => {
  const p = PANEL_SIZES[format];
  const story = format === 'story';
  return (
    <View>
      <PanelHero hero={model.hero} format={format} />
      {story && model.energy != null ? (
        <View style={{ marginTop: p.bar.gap }}>
          <CardBar share={model.energy} color={SHARE.brand} height={p.bar.height} />
        </View>
      ) : null}
      <View style={{ marginTop: p.sectionGap }}>
        <GaugeTiles gauges={model.gauges} format={format} />
      </View>
      {model.meals.length ? (
        <View style={{ marginTop: p.sectionGap }}>
          <BlockLabel label={model.mealsLabel} format={format} />
          <GaugeLines lines={model.meals} format={format} columns={story ? 1 : 2} />
        </View>
      ) : null}
    </View>
  );
};
