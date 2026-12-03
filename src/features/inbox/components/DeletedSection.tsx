import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { ChevronDownIcon, ChevronUpIcon } from '@/components/icons';
import { Button, HoldButton } from '@/components/ui';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

import { ACTION_SLOP } from './InboxRow';
import { InboxSection } from './InboxSection';

type Props = {
  count: number;
  /** Empties the section for good. */
  onClear: () => void;
  /** The deleted rows, each with Restore: drawn only while the section is open. */
  children: ReactNode;
};

/**
 * The third section (owner's call, 2026-12-03): what was deleted, folded by
 * default — the heading and its count — and opened on demand to restore a row
 * or, held, to empty it for good ("Clear all", a `HoldButton`: nothing brings
 * those back). Each visit of the inbox opens it folded again.
 */
export const DeletedSection = ({ count, onClear, children }: Props) => {
  const t = useT();
  const { muted } = useTheme();
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUpIcon : ChevronDownIcon;
  return (
    <InboxSection
      title={t('inbox.sectionDeleted')}
      count={count}
      right={
        <Button
          label={t(open ? 'inbox.hide' : 'inbox.show')}
          accessibilityLabel={t(open ? 'inbox.hideDeleted' : 'inbox.showDeleted')}
          accessibilityState={{ expanded: open }}
          leftIcon={<Chevron color={muted} size={15} />}
          variant="ghost"
          size="sm"
          fullWidth={false}
          hitSlop={ACTION_SLOP}
          onPress={() => setOpen((shown) => !shown)}
        />
      }
      footer={
        open ? (
          <View className="mt-3">
            <HoldButton
              label={t('inbox.clearDeleted')}
              accessibilityLabel={t('inbox.clearDeletedNamed')}
              size="sm"
              onComplete={onClear}
            />
          </View>
        ) : null
      }
    >
      {open ? children : null}
    </InboxSection>
  );
};
