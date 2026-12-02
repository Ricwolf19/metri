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
  /** The section's own actions after its cards ("Create your own", "Scan a program"). */
  children?: ReactNode;
  /** Replaces the heading's space above: `mt-0` when the section opens the tab. */
  className?: string;
  /** The tab's jump-row stop the heading marks (`SectionLabel`'s `anchor`). */
  anchor?: string;
};

/**
 * One of the Train tab's program lists (ready-made, at home, yours) under its
 * own heading; nothing when it has neither a program nor an action to show.
 */
export const ProgramSection = ({
  label,
  hint,
  icon,
  programs,
  children,
  className,
  anchor,
}: Props) =>
  programs.length || children ? (
    <>
      <SectionLabel label={label} hint={hint} icon={icon} anchor={anchor} className={className} />
      <View className="gap-3">
        {programs.map((p, i) => (
          <FadeInUp key={p.id} delay={i * STAGGER_MS}>
            <ProgramCard program={p} />
          </FadeInUp>
        ))}
        {children}
      </View>
    </>
  ) : null;
