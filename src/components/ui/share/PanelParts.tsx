import { View, type DimensionValue } from 'react-native';

import type { CardGauge, CardHero, SessionFormat } from './card-model';
import { PANEL_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { SHARE } from './palette';

/**
 * The pieces every panel card is drawn from (the calculator, a day and a week
 * of food, a trend, the week's muscles), all in the share palette: the hero, a
 * block's name, a bar, a row of gauges and a list line.
 */

const percent = (share: number): DimensionValue => `${Math.max(0, Math.min(1, share)) * 100}%`;

/** The number the card leads with: its name in lime, the number and its unit, a line in lime. */
export const PanelHero = ({ hero, format }: { hero: CardHero; format: SessionFormat }) => {
  const s = PANEL_SIZES[format].hero;
  return (
    <View>
      <CardText
        numberOfLines={1}
        style={[s.label, { color: SHARE.brand }]}
        className="font-mono-medium uppercase tracking-[2px]"
      >
        {hero.label}
      </CardText>
      <View style={{ marginTop: s.gaps.number }} className="flex-row items-baseline">
        <CardText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[s.value, { color: SHARE.ink }]}
          className="min-w-0 shrink font-sans-bold"
        >
          {hero.value}
        </CardText>
        {hero.unit ? (
          <CardText
            numberOfLines={1}
            style={[s.unit, { color: SHARE.muted, marginLeft: 6 }]}
            className="shrink-0 font-sans-medium"
          >
            {hero.unit}
          </CardText>
        ) : null}
      </View>
      {hero.note ? (
        // A story has room for a long note on two lines; a square shrinks it onto one.
        <CardText
          numberOfLines={format === 'story' ? 2 : 1}
          adjustsFontSizeToFit={format === 'square'}
          minimumFontScale={0.75}
          style={[s.note, { color: SHARE.brand, marginTop: s.gaps.note }]}
          className="font-sans-medium"
        >
          {hero.note}
        </CardText>
      ) : null}
    </View>
  );
};

/** A block's name over it ("Meals", "Inputs"): small, lime, uppercase. */
export const BlockLabel = ({ label, format }: { label: string; format: SessionFormat }) => {
  const s = PANEL_SIZES[format].blockLabel;
  return (
    <CardText
      numberOfLines={1}
      style={[s, { color: SHARE.brand, marginBottom: s.gap }]}
      className="font-mono-medium uppercase tracking-[2px]"
    >
      {label}
    </CardText>
  );
};

/** A filled track, `share` of the way along, in `color`. */
export const CardBar = ({
  share,
  color,
  height,
}: {
  share: number;
  color: string;
  height: number;
}) => (
  <View
    style={{ height, borderRadius: height / 2, backgroundColor: SHARE.track }}
    className="overflow-hidden"
  >
    <View
      style={{
        width: percent(share),
        height: '100%',
        borderRadius: height / 2,
        backgroundColor: color,
      }}
    />
  </View>
);

/**
 * A bar with a band framed OVER its fill (the week's target sets, as the
 * Metrics card draws it), so the band stays in sight however far the bar runs.
 */
export const BandBar = ({
  share,
  color,
  height,
  band,
}: {
  share: number;
  color: string;
  height: number;
  band: { start: number; end: number };
}) => (
  <View style={{ height: height + 4 }} className="justify-center">
    <CardBar share={share} color={color} height={height} />
    <View
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: percent(band.start),
        width: percent(band.end - band.start),
        borderColor: SHARE.line,
        borderWidth: 1,
        borderRadius: 2,
      }}
    />
  </View>
);

/**
 * Gauges side by side, one tile each: a swatch and the name, the number, what
 * it is read against, and its bar. Every tile keeps the target's line while
 * any has one, so the bars line up.
 */
export const GaugeTiles = ({ gauges, format }: { gauges: CardGauge[]; format: SessionFormat }) => {
  const { gauge, bar } = PANEL_SIZES[format];
  const targets = gauges.some((g) => g.target);
  return (
    <View style={{ gap: gauge.gap }} className="flex-row">
      {gauges.map((g) => (
        <View
          key={g.label}
          style={{
            backgroundColor: SHARE.tile,
            borderColor: SHARE.tileBorder,
            paddingHorizontal: gauge.paddingHorizontal,
            paddingVertical: gauge.paddingVertical,
          }}
          className="min-w-0 flex-1 rounded-field border"
        >
          <View className="flex-row items-center gap-1">
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: g.color }} />
            <CardText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              style={[gauge.label, { color: SHARE.muted }]}
              className="min-w-0 shrink font-mono-medium uppercase"
            >
              {g.label}
            </CardText>
          </View>
          <CardText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={[gauge.number, { color: SHARE.ink, marginTop: 2 }]}
            className="font-sans-bold"
          >
            {g.value}
          </CardText>
          {targets ? (
            <View style={{ height: gauge.target.lineHeight }}>
              {g.target ? (
                <CardText
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[gauge.target, { color: SHARE.dim }]}
                >
                  {g.target}
                </CardText>
              ) : null}
            </View>
          ) : null}
          <View style={{ marginTop: 4 }}>
            <CardBar share={g.share} color={g.color} height={Math.max(3, bar.height - 2)} />
          </View>
        </View>
      ))}
    </View>
  );
};

/**
 * Lines of a list (a meal and its calories): a swatch, the name, a quieter
 * figure, the number. In `columns` side by side, filled down each column.
 */
export const GaugeLines = ({
  lines,
  format,
  columns,
}: {
  lines: CardGauge[];
  format: SessionFormat;
  columns: number;
}) => {
  const s = PANEL_SIZES[format].line;
  const perColumn = Math.ceil(lines.length / Math.max(1, columns));
  const cols = Array.from({ length: Math.max(1, columns) }, (_, i) =>
    lines.slice(i * perColumn, (i + 1) * perColumn),
  ).filter((c) => c.length);
  return (
    <View className="flex-row gap-4">
      {cols.map((col, i) => (
        <View key={i} style={{ gap: s.gap }} className="min-w-0 flex-1">
          {col.map((l) => (
            <View key={l.label} className="flex-row items-center">
              <View
                style={{
                  width: s.fontSize * 0.6,
                  height: s.fontSize * 0.6,
                  borderRadius: s.fontSize * 0.3,
                  backgroundColor: l.color,
                  marginRight: 8,
                }}
              />
              <CardText
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[s, { color: SHARE.ink }]}
                className="min-w-0 flex-1 pr-2 font-sans-medium"
              >
                {l.label}
              </CardText>
              {l.target ? (
                <CardText
                  numberOfLines={1}
                  style={[s, { color: SHARE.dim, marginRight: 10 }]}
                  className="shrink-0 font-mono-medium"
                >
                  {l.target}
                </CardText>
              ) : null}
              <CardText
                numberOfLines={1}
                style={[s, { color: SHARE.ink }]}
                className="shrink-0 font-mono-medium"
              >
                {l.value}
              </CardText>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};
