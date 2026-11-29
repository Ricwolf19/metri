import { useWindowDimensions, View } from 'react-native';

import { ShareIcon } from '@/components/icons';
import {
  CARD_WIDTH,
  cardRatio,
  PressableScale,
  ScaledCard,
  SCREEN_GUTTER,
  ShareCard,
  type SessionFormat,
  type ShareCardModel,
} from '@/components/ui';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/** The preview never takes more than this share of the window's height. */
const PREVIEW_HEIGHT = 0.44;

/**
 * The session's card, live, in the page: the template the composer captures,
 * drawn scaled, with the share glyph on its corner. A tap opens the composer
 * (the style, the format, Share). One button to a screen reader, which hears
 * the page's own numbers already.
 */
export const ShareCardPreview = ({
  model,
  format,
  onPress,
}: {
  model: ShareCardModel;
  format: SessionFormat;
  onPress: () => void;
}) => {
  const t = useT();
  const { brandContrast } = useTheme();
  const { width, height } = useWindowDimensions();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('share.preview', { style: t(`share.style.${model.look}`) })}
      accessibilityHint={t('share.previewHint')}
      className="self-center"
    >
      <ScaledCard
        width={CARD_WIDTH}
        height={CARD_WIDTH * cardRatio(model.look, format)}
        maxWidth={width - 2 * SCREEN_GUTTER}
        maxHeight={height * PREVIEW_HEIGHT}
        transparent={model.look === 'sticker'}
      >
        <ShareCard model={model} format={format} />
      </ScaledCard>
      <View
        pointerEvents="none"
        className="absolute bottom-3 right-3 h-11 w-11 items-center justify-center rounded-full bg-brand"
      >
        <ShareIcon color={brandContrast} size={18} />
      </View>
    </PressableScale>
  );
};
