import * as Clipboard from 'expo-clipboard';
import { Text, View } from 'react-native';

import { Button, useToast } from '@/components/ui';
import { HINT_TEXT } from '@/components/ui/typography';
import type { SharePage } from '@/features/share/ShareComposer';
import { CardShareSheet } from '@/features/share/ShareSheet';
import { useI18n, useT } from '@/i18n';
import { openExternal } from '@/lib/open-external';
import { useNumberFormat } from '@/lib/useNumberFormat';

import type { CalcUnits } from '../measures';
import { calcShareModel } from '../share-model';
import type { CalcConfig, CalcValues } from '../types';
import { calcShareUrl, calcWebUrl } from '../web-link';

type Props = {
  visible: boolean;
  onClose: () => void;
  config: CalcConfig;
  /** The calculator's name, its page's heading. */
  title: string;
  /** What the maths reads now: kg and cm (`valuesIn`). */
  values: CalcValues;
  units: CalcUnits;
  result: ReturnType<CalcConfig['compute']>;
};

/**
 * A calculator's "Share result" (owner's call, 2026-12-03, as metrifitness.com's):
 * its card in the composer, and two ways to the web with the same inputs —
 * the calculator itself, opened on them, and the link to its result page to
 * paste for someone (`web-link.ts`). Nothing leaves until one is tapped, and
 * a local lifter may tap them like any link out.
 */
export const CalcShareSheet = ({
  visible,
  onClose,
  config,
  title,
  values,
  units,
  result,
}: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const { style } = useNumberFormat();
  const toast = useToast();

  const pages = (): SharePage[] =>
    result
      ? [
          {
            key: 'calc',
            label: title,
            model: (format) =>
              calcShareModel({ config, title, result, values, units, format, locale, t, style }),
          },
        ]
      : [];

  // The clipboard is out of sight: said in a toast.
  const copyLink = async () => {
    await Clipboard.setStringAsync(calcShareUrl(config, values, locale));
    toast.success(t('calcShare.copied'));
  };

  return (
    <CardShareSheet
      visible={visible}
      onClose={onClose}
      title={t('calcShare.title')}
      pages={pages}
      actions={
        <View>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Button
                label={t('calcShare.openWeb')}
                variant="secondary"
                onPress={() => openExternal(calcWebUrl(config, values, locale))}
              />
            </View>
            <View className="flex-1">
              <Button
                label={t('calcShare.copyLink')}
                variant="secondary"
                onPress={() => void copyLink()}
              />
            </View>
          </View>
          <Text className={`mt-1.5 ${HINT_TEXT}`}>{t('calcShare.linkHint')}</Text>
        </View>
      }
    />
  );
};
