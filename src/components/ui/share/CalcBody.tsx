import { View } from 'react-native';

import type { CalcCardModel, SessionFormat, ShareMetric } from './card-model';
import { PANEL_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { MetricTiles } from './MetricTiles';
import { SHARE } from './palette';
import { BlockLabel, PanelHero } from './PanelParts';

/** Three to a row, filled left to right: the inputs read like the calculator's own fields. */
const inputRows = (inputs: readonly ShareMetric[]): ShareMetric[][] => {
  const rows: ShareMetric[][] = [];
  for (let i = 0; i < inputs.length; i += 3) rows.push(inputs.slice(i, i + 3));
  return rows;
};

/**
 * A calculator's result, as metrifitness.com's own card says it: the result large,
 * its name and what it means, the inputs it came from, then its other rows.
 */
export const CalcBody = ({ model, format }: { model: CalcCardModel; format: SessionFormat }) => {
  const p = PANEL_SIZES[format];
  return (
    <View>
      <PanelHero hero={model.hero} format={format} />
      {model.inputs.length ? (
        <View style={{ marginTop: p.sectionGap }}>
          <BlockLabel label={model.inputsLabel} format={format} />
          <View style={{ gap: p.input.gap }}>
            {inputRows(model.inputs).map((row) => (
              <View key={row.map((m) => m.label).join('|')} className="flex-row gap-3">
                {row.map((m) => (
                  <View key={m.label} className="min-w-0 flex-1">
                    <CardText
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={[p.input.label, { color: SHARE.muted }]}
                      className="font-mono-medium uppercase tracking-wider"
                    >
                      {m.label}
                    </CardText>
                    <CardText
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                      style={[p.input.number, { color: SHARE.ink }]}
                      className="font-sans-semibold"
                    >
                      {m.value}
                    </CardText>
                  </View>
                ))}
                {/* A short last row keeps its columns where the rows above have them. */}
                {Array.from({ length: 3 - row.length }, (_, i) => (
                  <View key={`gap-${i}`} className="flex-1" />
                ))}
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {model.rows.length ? (
        <View style={{ marginTop: p.sectionGap }}>
          <MetricTiles metrics={model.rows} format={format} />
        </View>
      ) : null}
    </View>
  );
};
