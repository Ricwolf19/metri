import { View } from 'react-native';

import type { SessionFormat, SummaryCardModel } from './card-model';
import { CARD_SIZES } from './card-sizes';
import { CardText } from './CardText';
import { MetricTiles } from './MetricTiles';
import { SHARE } from './palette';

type Props = { model: SummaryCardModel; format: SessionFormat };

/**
 * The summary style's body: the hero number — the top exercise's top set with
 * its name and the reason it is the top one, or the session's volume with the
 * top exercise set apart under it — then the stats.
 */
export const SummaryBody = ({ model, format }: Props) => {
  const s = CARD_SIZES[format];
  const { hero, highlight } = model;
  const box = s.highlight;
  return (
    <View>
      <CardText
        numberOfLines={1}
        style={[s.heroLabel, { color: SHARE.brand }]}
        className="font-mono-medium uppercase tracking-[2px]"
      >
        {hero.kind === 'lift' ? `★ ${hero.label}` : hero.label}
      </CardText>
      {hero.kind === 'lift' ? (
        <>
          <CardText
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[s.heroName, { color: SHARE.ink, marginTop: s.heroGaps.name }]}
            className="font-sans-bold"
          >
            {hero.name}
          </CardText>
          <CardText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={[s.heroValue, { color: SHARE.ink, marginTop: s.heroGaps.number }]}
            className="font-sans-bold"
          >
            {hero.value}
          </CardText>
          {/* A story has room for a long reason on two lines; a square shrinks it onto one. */}
          <CardText
            numberOfLines={format === 'story' ? 2 : 1}
            adjustsFontSizeToFit={format === 'square'}
            minimumFontScale={0.75}
            style={[s.heroNote, { color: SHARE.brand, marginTop: s.heroGaps.note }]}
            className="font-sans-medium"
          >
            {hero.note}
          </CardText>
        </>
      ) : (
        <CardText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[s.volumeValue, { color: SHARE.ink, marginTop: s.heroGaps.number }]}
          className="font-sans-bold"
        >
          {hero.value}
        </CardText>
      )}

      {highlight ? (
        <View
          style={{
            borderColor: SHARE.brandSoft,
            backgroundColor: SHARE.tile,
            marginTop: s.sectionGap,
            paddingHorizontal: box.paddingHorizontal,
            paddingVertical: box.paddingVertical,
          }}
          className="rounded-field border"
        >
          <CardText
            numberOfLines={1}
            style={[box.label, { color: SHARE.brand }]}
            className="font-mono-medium uppercase tracking-[2px]"
          >
            ★ {highlight.label}
          </CardText>
          <View className="mt-1 flex-row items-baseline">
            <CardText
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[box.title, { color: SHARE.ink }]}
              className="min-w-0 flex-1 pr-3 font-sans-bold"
            >
              {highlight.title}
            </CardText>
            <CardText
              numberOfLines={1}
              style={[box.detail, { color: SHARE.ink }]}
              className="shrink-0 font-mono-medium"
            >
              {highlight.detail}
            </CardText>
          </View>
          <CardText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={[box.note, { color: SHARE.line }]}
            className="mt-0.5"
          >
            {highlight.note}
          </CardText>
        </View>
      ) : null}

      <View style={{ marginTop: s.sectionGap }}>
        <MetricTiles metrics={model.metrics} format={format} />
      </View>
    </View>
  );
};
