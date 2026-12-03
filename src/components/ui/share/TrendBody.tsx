import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import type { SessionFormat, TrendCardModel } from './card-model';
import { CARD_SIZES, PANEL_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { CARD_WIDTH } from './formats';
import { MetricTiles } from './MetricTiles';
import { SHARE } from './palette';
import { PanelHero } from './PanelParts';
import { trendGeometry } from './trend-geometry';

/**
 * A number over time: the latest large with its change in lime, the series as
 * a line (broken where a week has no reading, the last point solid), where it
 * starts and ends under it, then the tiles. The line is an SVG — native views
 * the capture keeps, never a Skia canvas it may not.
 */
export const TrendBody = ({ model, format }: { model: TrendCardModel; format: SessionFormat }) => {
  const p = PANEL_SIZES[format];
  const width = CARD_WIDTH - 2 * CARD_SIZES[format].frame.padX;
  const height = p.chart.height;
  const g = trendGeometry(model.points, width, height, p.chart.dot + 2);
  const last = g.dots.at(-1);
  const gradient = `trend-${format}`;
  return (
    <View>
      <PanelHero hero={model.hero} format={format} />
      <View style={{ marginTop: p.sectionGap }}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={SHARE.brand} stopOpacity={0.24} />
              <Stop offset="1" stopColor={SHARE.brand} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {g.areas.map((d) => (
            <Path key={`a${d}`} d={d} fill={`url(#${gradient})`} />
          ))}
          {g.lines.map((d) => (
            <Path
              key={`l${d}`}
              d={d}
              fill="none"
              stroke={SHARE.brand}
              strokeWidth={p.chart.stroke}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {g.dots.slice(0, -1).map((d) => (
            <Circle
              key={`${d.x}-${d.y}`}
              cx={d.x}
              cy={d.y}
              r={p.chart.dot / 2}
              fill={SHARE.bg}
              stroke={SHARE.brand}
              strokeWidth={1.5}
            />
          ))}
          {last ? <Circle cx={last.x} cy={last.y} r={p.chart.dot} fill={SHARE.brand} /> : null}
        </Svg>
        <View style={{ marginTop: 4 }} className="flex-row justify-between gap-3">
          <CardText
            numberOfLines={1}
            style={[p.chart.axis, { color: SHARE.muted }]}
            className="min-w-0 shrink font-mono-medium"
          >
            {model.axis.from}
          </CardText>
          <CardText
            numberOfLines={1}
            style={[p.chart.axis, { color: SHARE.muted }]}
            className="min-w-0 shrink text-right font-mono-medium"
          >
            {model.axis.to}
          </CardText>
        </View>
      </View>
      {model.metrics.length ? (
        <View style={{ marginTop: p.sectionGap }}>
          <MetricTiles metrics={model.metrics} format={format} />
        </View>
      ) : null}
    </View>
  );
};
