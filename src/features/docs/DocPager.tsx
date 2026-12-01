import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import type { DocSection } from './types';

const Link = ({ doc, next }: { doc: DocSection; next: boolean }) => {
  const t = useT();
  const router = useRouter();
  const { muted } = useTheme();
  const label = t(next ? 'docs.next' : 'docs.prev');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/docs/[id]', params: { id: doc.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${doc.title}`}
      className={[
        'min-h-11 flex-1 rounded-card border border-ink-700 bg-ink-850 p-4 active:opacity-80',
        next ? 'items-end' : 'items-start',
      ].join(' ')}
    >
      <View className="flex-row items-center gap-1">
        {next ? null : <ChevronLeftIcon color={muted} size={14} />}
        <Text
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="font-mono-medium text-xs uppercase tracking-wider text-ink-400"
        >
          {label}
        </Text>
        {next ? <ChevronRightIcon color={muted} size={14} /> : null}
      </View>
      <Text
        className={[
          'mt-1.5 text-base font-sans-semibold text-ink-50',
          next ? 'text-right' : 'text-left',
        ].join(' ')}
      >
        {doc.title}
      </Text>
    </Pressable>
  );
};

/**
 * The guides before and after this one in its own section, at the end of the
 * page (the web's footer links, kept to the section: reading on stays on the
 * subject). A side with no guide leaves its half empty, so "Next" keeps its place.
 */
export const DocPager = ({ prev, next }: { prev: DocSection | null; next: DocSection | null }) => {
  if (!prev && !next) return null;
  return (
    <View className="mt-10 flex-row gap-3">
      {prev ? <Link doc={prev} next={false} /> : <View className="flex-1" />}
      {next ? <Link doc={next} next /> : <View className="flex-1" />}
    </View>
  );
};
