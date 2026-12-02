import { Text, View } from 'react-native';

import { XIcon } from '@/components/icons';
import { Card, IconButton, Input, UnitSuffix } from '@/components/ui';
import { ITEM_TITLE, META_TEXT } from '@/components/ui/typography';
import { useI18n, useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { useCatalogLookup } from '../catalog';
import { lineFromDraft, type LineDraft } from '../food-lines';
import { entryLabel } from '../foods';

type Props = {
  lines: readonly LineDraft[];
  onGrams: (index: number, text: string) => void;
  onRemove: (index: number) => void;
};

/**
 * The foods of a recipe or a saved meal, each its name over its calories, its grams to change
 * (a quick add has none: its numbers stand) and an × that takes it out of the draft — nothing is
 * written until the screen's Save.
 */
export const FoodLinesCard = ({ lines, onGrams, onRemove }: Props) => {
  const t = useT();
  const { locale } = useI18n();
  const lookup = useCatalogLookup();
  const { muted } = useTheme();
  return (
    <Card className="gap-0 py-1">
      {lines.map((line, i) => {
        const name = entryLabel(line, lookup, locale);
        const stored = lineFromDraft(line);
        return (
          <View
            key={line.key}
            className={[
              'min-h-11 flex-row items-center py-3',
              i > 0 ? 'border-t border-ink-700' : '',
            ].join(' ')}
          >
            <View className="min-w-0 flex-1 pr-2">
              <Text className={ITEM_TITLE} numberOfLines={2}>
                {name}
              </Text>
              <Text className={META_TEXT}>
                {line.per100
                  ? stored
                    ? t('foodLog.kcal', { n: stored.kcal })
                    : '—'
                  : t('foodLine.noWeight', { kcal: line.fixed?.kcal ?? 0 })}
              </Text>
            </View>
            {line.per100 ? (
              <View className="w-28">
                <Input
                  value={line.grams}
                  onChangeText={(v) => onGrams(i, v)}
                  keyboardType="decimal-pad"
                  maxLength={7}
                  selectTextOnFocus
                  accessibilityLabel={t('foodLine.grams', { food: name })}
                  rightSlot={<UnitSuffix label="g" />}
                />
              </View>
            ) : null}
            <View className="ml-1">
              <IconButton
                tone="ghost"
                icon={<XIcon color={muted} size={16} />}
                onPress={() => onRemove(i)}
                accessibilityLabel={t('foodLine.remove', { food: name })}
              />
            </View>
          </View>
        );
      })}
    </Card>
  );
};
