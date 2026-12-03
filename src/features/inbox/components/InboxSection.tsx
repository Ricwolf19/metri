import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Button, Card, SectionLabel } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import { ACTION_SLOP, type InboxGlyph } from './InboxRow';

type Props = {
  title: string;
  /** The section's count on a badge beside its title; absent, no badge. */
  count?: number;
  /** `unread`: lime, the bell's own badge. `quiet`: grey, for what is read or deleted. */
  tone?: 'unread' | 'quiet';
  /** Under the title, in words ("2 of 7 done"). */
  hint?: string;
  /** The section's bulk action, on the title's line ("Mark all as read"). */
  right?: ReactNode;
  /** The first section of a pane sits close under the segments. */
  first?: boolean;
  /** Between the heading and the card (the first steps' bar). */
  lead?: ReactNode;
  /** The rows, drawn as one card with a hairline between each; none, no card. */
  children?: ReactNode;
  /** After the card ("Clear all"). */
  footer?: ReactNode;
};

/**
 * One section of the inbox (owner's call, 2026-12-03: "a clear badge and a
 * clean container section"): its `SectionLabel` with the count on a badge — a
 * number drawn AND read, right after the heading — and its bulk action, then
 * its rows on one card.
 */
export const InboxSection = ({
  title,
  count,
  tone = 'quiet',
  hint,
  right,
  first = false,
  lead,
  children,
  footer,
}: Props) => {
  const { num } = useNumberFormat();
  const rows = Children.toArray(children);
  return (
    <View>
      <SectionLabel
        label={title}
        hint={hint}
        className={first ? 'mt-1' : 'mt-8'}
        info={
          count == null ? undefined : (
            <View
              className={[
                'min-h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5',
                tone === 'unread' ? 'bg-lime-400' : 'bg-ink-700',
              ].join(' ')}
            >
              <Text
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className={[
                  'font-sans-bold text-xs',
                  tone === 'unread' ? 'text-ink-950' : 'text-ink-200',
                ].join(' ')}
              >
                {num(count)}
              </Text>
            </View>
          )
        }
        right={right}
      />
      {lead}
      {rows.length ? (
        <Card padded={false} className="px-4">
          {rows.map((row, i) => (
            <Fragment key={isValidElement(row) && row.key != null ? row.key : i}>
              {i > 0 ? <View className="h-px bg-ink-700" /> : null}
              {row}
            </Fragment>
          ))}
        </Card>
      ) : null}
      {footer}
    </View>
  );
};

/** A section's bulk action on its title's line ("Mark all as read", "Delete all read"). */
export const SectionAction = ({
  label,
  icon: Icon,
  onPress,
}: {
  label: string;
  icon: InboxGlyph;
  onPress: () => void;
}) => {
  const { muted } = useTheme();
  return (
    <Button
      label={label}
      leftIcon={<Icon color={muted} size={15} />}
      variant="ghost"
      size="sm"
      fullWidth={false}
      // A small button, lifted to 44 dp like every row action.
      hitSlop={ACTION_SLOP}
      onPress={onPress}
    />
  );
};
