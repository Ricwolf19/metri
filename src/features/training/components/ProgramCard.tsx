import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Card, ClampedText, PressableScale } from '@/components/ui';
import type { Program } from '@/db/schema';
import { presetProgramCopy } from '@/features/training/programs';
import { useI18n, useT } from '@/i18n';

import { StartButton } from './StartButton';

type Props = { program: Program };

/**
 * Program tile: the name with its Start inline beside it (to validation +
 * schedule), then the description clamped to two lines whose "Read more" opens
 * the detail, as the body does (edit/delete live there).
 */
export const ProgramCard = ({ program }: Props) => {
  const router = useRouter();
  const t = useT();
  const { locale } = useI18n();
  const preset = presetProgramCopy(program.id, locale);
  const name = preset?.name ?? program.name;
  const openDetail = () =>
    router.push({ pathname: '/training/program/[id]', params: { id: program.id } });

  return (
    <PressableScale onPress={openDetail}>
      <Card>
        <View className="flex-row items-center gap-3">
          <Text
            className="min-w-0 flex-1 text-base font-sans-semibold text-ink-50"
            numberOfLines={2}
          >
            {name}
          </Text>
          <StartButton
            accessibilityLabel={t('training.startProgram', { name })}
            onPress={() =>
              router.push({ pathname: '/training/start/[id]', params: { id: program.id } })
            }
          />
        </View>
        <ClampedText
          lines={2}
          onReadMore={openDetail}
          className={[
            'mt-1.5 text-sm leading-5',
            program.description ? 'text-ink-300' : 'text-ink-500',
          ].join(' ')}
        >
          {preset?.description ?? (program.description || t('training.noDescription'))}
        </ClampedText>
      </Card>
    </PressableScale>
  );
};
