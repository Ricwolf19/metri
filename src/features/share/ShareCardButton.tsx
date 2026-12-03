import { useState } from 'react';

import { ShareIcon } from '@/components/icons';
import { IconButton } from '@/components/ui';
import { useTheme } from '@/theme/theme-context';

import type { SharePage } from './ShareComposer';
import { CardShareSheet } from './ShareSheet';

/**
 * A section's share glyph (a section heading's `right`, a card's corner): a
 * ghost button, named by what it shares, that opens the composer on `pages`.
 * The sheet mounts on the first tap, so a section that is only read never
 * builds a card.
 */
export const ShareCardButton = ({
  label,
  pages,
  actions,
}: {
  /** What it shares, spoken and heading the sheet ("Share your weight trend"). */
  label: string;
  pages: () => SharePage[];
  actions?: React.ReactNode;
}) => {
  const { muted } = useTheme();
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  return (
    <>
      <IconButton
        tone="ghost"
        icon={<ShareIcon color={muted} size={18} />}
        onPress={() => {
          setAsked(true);
          setOpen(true);
        }}
        accessibilityLabel={label}
      />
      {asked ? (
        <CardShareSheet
          visible={open}
          onClose={() => setOpen(false)}
          title={label}
          pages={pages}
          actions={actions}
        />
      ) : null}
    </>
  );
};
