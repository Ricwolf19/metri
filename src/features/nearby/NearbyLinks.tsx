import { Pressable, Text, View } from 'react-native';

import { MapPinIcon } from '@/components/icons';
import { ScrollRow } from '@/components/ui';
import type { Surface } from '@/components/ui/edge-fade';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { openExternal } from '@/lib/open-external';
import { useTheme } from '@/theme/theme-context';

import { NEARBY_COPY, nearbyUrl, type NearbyPlace } from './nearby';

type Props = {
  places: readonly NearbyPlace[];
  /** The side padding of the box the strip spans (`gutter.ts`), as `ScrollRow` takes it. */
  bleed?: number;
  /** The fill behind the strip, for one placed straight on a box that paints its own. */
  surface?: Surface;
  /** Margins; the block keeps none of its own. */
  className?: string;
};

/**
 * "Near you": a Google Maps search per place, as chips on one scrolling strip,
 * then the line that says whose results they are (`nearby.ts`). Quieter than a
 * card on purpose: a kicker and small links, like the web's. A chip is a link
 * out of the app, opened only through `openExternal`; nothing is counted (app
 * telemetry is for surprises only). An empty list renders nothing.
 */
export const NearbyLinks = ({ places, bleed, surface, className }: Props) => {
  const t = useT();
  const { muted } = useTheme();
  if (!places.length) return null;
  return (
    <View className={className}>
      <Text
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="mb-2 font-mono-medium text-xs uppercase tracking-wider text-ink-400"
      >
        {t('nearby.title')}
      </Text>
      <ScrollRow bleed={bleed} surface={surface}>
        {places.map((place) => (
          <Pressable
            key={place}
            onPress={() => openExternal(nearbyUrl(place, t))}
            accessibilityRole="link"
            accessibilityHint={t('nearby.opensMaps')}
            className="min-h-11 shrink-0 flex-row items-center gap-1.5 rounded-full border border-ink-700 bg-ink-800 px-3.5"
          >
            <MapPinIcon color={muted} size={14} />
            <Text
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              numberOfLines={1}
              className="text-sm font-sans-medium text-ink-200"
            >
              {t(NEARBY_COPY[place].label)}
            </Text>
          </Pressable>
        ))}
      </ScrollRow>
      <Text className="mt-2 text-xs leading-5 text-ink-400">{t('nearby.note')}</Text>
    </View>
  );
};
