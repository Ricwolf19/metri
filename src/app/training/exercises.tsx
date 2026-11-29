import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ChevronRightIcon, PlusIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import { Button, Screen, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { ExerciseList } from '@/features/training/components/ExerciseList';
import { NewExerciseForm } from '@/features/training/components/NewExerciseForm';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/** Exercise library: every catalog + custom movement → technique cues and history. */
const ExerciseLibrary = () => {
  const router = useRouter();
  const t = useT();
  const toast = useToast();
  const { user } = useAuth();
  const { brand, muted } = useTheme();
  const [creating, setCreating] = useState(false);

  if (!user) return <Redirect href="/" />;

  return (
    // The list scrolls itself (a virtualized FlashList); only the form needs the screen's scroll.
    // The search stays put under the bar, so the room above it does too (`pt-2`: TOP_BAR_GAP).
    <Screen
      scroll={creating}
      edges={['top']}
      contentClassName={creating ? 'px-5 pb-10' : 'px-5 pt-2'}
      header={
        <TopBar
          showBack
          showAvatar={false}
          title={t('exercise.library')}
          subtitle={t('exercise.librarySub')}
        />
      }
    >
      {creating ? (
        <NewExerciseForm
          userId={user.id}
          submitLabel={t('editor.addExercise')}
          onCancel={() => setCreating(false)}
          // The list it joins is alphabetical and long: the new row is rarely in sight.
          onCreated={(exercise) => {
            setCreating(false);
            toast.success(t('exercise.createdToast', { name: exercise.name }));
          }}
        />
      ) : (
        <ExerciseList
          userId={user.id}
          onPick={(e) => router.push({ pathname: '/training/exercise/[id]', params: { id: e.id } })}
          rowIcon={<ChevronRightIcon color={muted} size={18} />}
          above={
            <View className="mt-4">
              <Button
                variant="brandSoft"
                label={t('editor.newExercise')}
                leftIcon={<PlusIcon color={brand} size={18} />}
                onPress={() => setCreating(true)}
              />
            </View>
          }
        />
      )}
    </Screen>
  );
};

export default ExerciseLibrary;
