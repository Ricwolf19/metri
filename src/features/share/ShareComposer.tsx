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
  type ShareCardModel,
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

/** One card the composer offers: its name in the picker, and its model in a format. */
export type SharePage = {
  key: string;
  label: string;
  model: (format: SessionFormat) => ShareCardModel;
};

type CardComposerProps = {
  /** The sheet's heading: "Share session", "Share this result". */
  title: string;
  /** The cards side by side, the first shown on open; one card hides the picker. */
  pages: SharePage[];
  /** More ways out under the pickers (the calculator's "Open on the web", "Copy link"). */
  actions?: React.ReactNode;
};

/**
 * The share sheet's body, for any card: the cards side by side — swipe
 * between them, or pick one by name — the format, then Share, which hands the
 * PNG of the card in view to the OS sheet at 1080 px wide. The card is the
 * live template (`ShareCard`), so what is previewed is what leaves; only the
 * card in view carries the capture ref. A dismissed share sheet is a choice,
 * not a failure: only a real one is toasted.
 */
export const CardComposer = ({ title, pages, actions }: CardComposerProps) => {
  const t = useT();
  const toast = useToast();
  const { brandContrast } = useTheme();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { ref, share, busy } = useShareCard(t('share.action'));
  const pager = useRef<ScrollView>(null);
  // The sheet spans the window: its width is the page's until the pager is measured.
  const [pageWidth, setPageWidth] = useState(windowWidth);
  const [picked, setPicked] = useState<string>(pages[0]?.key ?? '');
  const [format, setFormat] = useState<SessionFormat>('story');

  // A card the data can no longer take (Records, once none is left) reads as the first.
  const page = pages.find((p) => p.key === picked) ?? pages[0];
  const models = pages.map((p) => p.model(format));
  const model = models[pages.indexOf(page)];
  const fixedShape = model?.look === 'sticker';
  const previewHeight = composerPreviewHeight(windowHeight);

  // The page under the lifter's finger is the card picked, from the first frame
  // of a drag: settling only on `onMomentumScrollEnd` let a Share tapped mid-fling
  // capture the card left behind, and iOS fires no momentum end at all for a
  // drag released right on a page. A jump from the picker scrolls the pager
  // itself, and must not flick the selection through the pages it passes.
  const dragging = useRef(false);
  const settle = (offsetX: number) =>
    setPicked(pages[settledPage(offsetX, pageWidth, pages.length)].key);
  const pick = (next: string) => {
    dragging.current = false;
    setPicked(next);
    pager.current?.scrollTo({
      x: pages.findIndex((p) => p.key === next) * pageWidth,
      animated: true,
    });
  };
  const onShare = async () => {
    if (!model) return;
    if (shareFailed(await share(exportSize(model.look, format)))) toast.error(t('share.failed'));
  };

  if (!page || !model) return null;

  return (
    <>
      <ScrollArea inSheet beforeFooter>
        <Text accessibilityRole="header" className="text-lg font-sans-bold text-ink-50">
          {title}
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
            scrollEnabled={pages.length > 1}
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
            {pages.map((p, i) => (
              <View
                key={p.key}
                accessible
                accessibilityLabel={t('share.preview', { style: p.label })}
                style={{ width: pageWidth, height: previewHeight }}
                className="items-center justify-center"
              >
                <ScaledShareCard
                  ref={p.key === page.key ? ref : undefined}
                  model={models[i]}
                  format={format}
                  maxWidth={pageWidth - 2 * SHEET_GUTTER}
                  maxHeight={previewHeight}
                />
              </View>
            ))}
          </ScrollView>
        </View>

        <View className="mt-4 gap-4">
          {pages.length > 1 ? (
            <SegmentedControl
              label={t('share.style')}
              segments={pages.map((p) => ({ value: p.key, label: p.label }))}
              value={page.key}
              onChange={pick}
            />
          ) : null}
          <View>
            {/* The sticker keeps its own shape: the format stays in view, inert. */}
            <SegmentedControl
              label={t('share.format')}
              segments={FORMATS.map((f) => ({ value: f, label: t(`share.format.${f}`) }))}
              value={format}
              onChange={setFormat}
              disabled={fixedShape}
            />
            {/* Two lines held (`min-h-8` = 2 × `leading-4`): a longer hint never resizes the sheet. */}
            <Text className="mt-1.5 min-h-8 text-xs leading-4 text-ink-300">
              {fixedShape ? t('share.stickerHint') : t(`share.formatHint.${format}`)}
            </Text>
          </View>
          {actions}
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

/**
 * A session's composer: its card in each style it can take (`shareLooks`),
 * opening on the summary as a story, the card the summary screen shows.
 */
export const ShareComposer = ({ data }: { data: SessionShareData }) => {
  const t = useT();
  const { style } = useNumberFormat();
  const pages: SharePage[] = shareLooks(data.summary).map((look) => ({
    key: look,
    label: t(`share.style.${look}`),
    model: (format) => sessionShareModel({ ...data, look, format, t, style }),
  }));
  return <CardComposer title={t('share.session')} pages={pages} />;
};
