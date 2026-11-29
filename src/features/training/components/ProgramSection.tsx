import type { ReactNode } from 'react';
import { View } from 'react-native';

import { FadeInUp, SectionLabel } from '@/components/ui';
import type { Program } from '@/db/schema';

import { ProgramCard } from './ProgramCard';

/** Each card fades in this long after the one above it. */
const STAGGER_MS = 60;

type Props = {
  label: string;
  hint?: string;
  icon?: ReactNode;
  programs: readonly Program[];
};

/** One of the Train tab's program lists (yours, recommended, at home); nothing when empty. */
export const ProgramSection = ({ label, hint, icon, programs }: Props) =>
  programs.length ? (
    <>
      <SectionLabel label={label} hint={hint} icon={icon} className="mt-6" />
      <View className="gap-3">
        {programs.map((p, i) => (
          <FadeInUp key={p.id} delay={i * STAGGER_MS}>
            <ProgramCard program={p} />
          </FadeInUp>
        ))}
      </View>
    </>
  ) : null;
