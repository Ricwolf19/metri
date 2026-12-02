import { useRef, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { ShareIcon } from '@/components/icons';
import {
  Button,
  ScrollArea,
  SegmentedControl,
  SHEET_GUTTER,
  useToast,
  type SessionFormat,
  type ShareLook,
} from '@/components/ui';
import { useT } from '@/i18n';
import { shareFailed } from '@/lib/share-file';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useShareCard } from '@/lib/useShareCard';
import { useTheme } from '@/theme/theme-context';

import { composerPreviewHeight, exportSize, settledPage } from './composer';
import { sessionShareModel, shareLooks, type SessionShareData } from './models';
import { ScaledShareCard } from './ScaledShareCard';

const FORMATS: SessionFormat[] = ['story', 'square'];

/**
 * The share sheet's body: the session's card in each style it can take, side
 * by side — swipe between them, or pick one by name — the format, then Share,
 * which hands the PNG of the card in view to the OS sheet at 1080 px wide.
 * The card is the live template (`ShareCard`), so what is previewed is what
 * leaves; only the card in view carries the capture ref. A dismissed share
 * sheet is a choice, not a failure: only a real one is toasted.
 */
export const ShareComposer = ({ data }: { data: SessionShareData }) => {
  const t = useT();
  const toast = useToast();
  const { style } = useNumberFormat();
  const { brandContrast } = useTheme();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { ref, share, busy } = useShareCard(t('share.action'));
  const pager = useRef<ScrollView>(null);
  // The sheet spans the window: its width is the page's until the pager is measured.
  const [pageWidth, setPageWidth] = useState(windowWidth);
  const [picked, setPicked] = useState<ShareLook>('summary');
  const [format, setFormat] = useState<SessionFormat>('story');

  const looks = shareLooks(data.summary);
  // A style the session cannot take (Records, once none is left) reads as the first.
  const look = looks.includes(picked) ? picked : looks[0];
  const previewHeight = composerPreviewHeight(windowHeight);

  // The page under the lifter's finger is the style picked, from the first frame
  // of a drag: settling only on `onMomentumScrollEnd` let a Share tapped mid-fling
  // capture the style left behind, and iOS fires no momentum end at all for a
  // drag released right on a page. A jump from the style picker scrolls the pager
  // itself, and must not flick the selection through the pages it passes.
  const dragging = useRef(false);
  const settle = (offsetX: number) =>
    setPicked(looks[settledPage(offsetX, pageWidth, looks.length)]);
  const pick = (next: ShareLook) => {
    dragging.current = false;
    setPicked(next);
    pager.current?.scrollTo({ x: looks.indexOf(next) * pageWidth, animated: true });
  };
  const onShare = async () => {
    if (shareFailed(await share(exportSize(look, format)))) toast.error(t('share.failed'));
  };

  return (
    <>
      <ScrollArea inSheet beforeFooter>
        <Text accessibilityRole="header" className="text-lg font-sans-bold text-ink-50">
          {t('share.session')}
        </Text>

        {/* Runs to the sheet's edges, so a card slides in from the edge, not the padding. */}
        <View
          style={{ marginHorizontal: -SHEET_GUTTER }}
          className="mt-3"
          onLayout={(e) => setPageWidth(e.nativeEvent.layout.width)}
        >
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            overScrollMode="never"
            scrollEventThrottle={32}
            onScrollBeginDrag={() => {
              dragging.current = true;
            }}
            onScroll={(e) => {
              if (dragging.current) settle(e.nativeEvent.contentOffset.x);
            }}
            onScrollEndDrag={(e) => settle(e.nativeEvent.contentOffset.x)}
            onMomentumScrollEnd={(e) => {
              dragging.current = false;
              settle(e.nativeEvent.contentOffset.x);
            }}
          >
            {looks.map((l) => (
              <View
                key={l}
                accessible
                accessibilityLabel={t('share.preview', { style: t(`share.style.${l}`) })}
                style={{ width: pageWidth, height: previewHeight }}
                className="items-center justify-center"
              >
                <ScaledShareCard
                  ref={l === look ? ref : undefined}
                  model={sessionShareModel({ ...data, look: l, format, t, style })}
                  format={format}
                  maxWidth={pageWidth - 2 * SHEET_GUTTER}
                  maxHeight={previewHeight}
                />
              </View>
            ))}
          </ScrollView>
        </View>

        <View className="mt-4 gap-4">
          <SegmentedControl
            label={t('share.style')}
            segments={looks.map((l) => ({ value: l, label: t(`share.style.${l}`) }))}
            value={look}
            onChange={pick}
          />
          <View>
            {/* The sticker keeps its own shape: the format stays in view, inert. */}
            <SegmentedControl
              label={t('share.format')}
              segments={FORMATS.map((f) => ({ value: f, label: t(`share.format.${f}`) }))}
              value={format}
              onChange={setFormat}
              disabled={look === 'sticker'}
            />
            {/* Two lines held (`min-h-8` = 2 × `leading-4`): a longer hint never resizes the sheet. */}
            <Text className="mt-1.5 min-h-8 text-xs leading-4 text-ink-300">
              {look === 'sticker' ? t('share.stickerHint') : t(`share.formatHint.${format}`)}
            </Text>
          </View>
        </View>
      </ScrollArea>

      <View style={{ paddingHorizontal: SHEET_GUTTER }} className="pb-3 pt-3">
        <Button
          variant="brand"
          size="xl"
          label={t('share.action')}
          loading={busy}
          leftIcon={<ShareIcon color={brandContrast} size={20} />}
          onPress={() => void onShare()}
        />
        <Text className="mt-2 text-center text-xs leading-4 text-ink-300">
          {t('share.privacy')}
        </Text>
      </View>
    </>
  );
};
