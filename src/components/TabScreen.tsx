import { useSpotlight } from '@/features/spotlight/SpotlightProvider';

import { TabHeader } from './TabHeader';
import { Screen } from './ui/Screen';

type Props = {
  /** The tab's name, in its title row. */
  title: string;
  /** What the tab is for, under the title row; it wraps. */
  subtitle?: string;
  children: React.ReactNode;
};

/**
 * The frame every tab screen shares, so the four never drift apart: a scroll
 * `Screen` that pads the status bar only (the docked `TabBar` under it holds
 * the bottom inset), the screen gutter and the room after the last block, the
 * hold-at-top that opens the spotlight (only tabs opt in, src/components/AGENTS.md "Spotlight"),
 * and its `TabHeader` title row as the first block.
 */
export const TabScreen = ({ title, subtitle, children }: Props) => {
  const spotlight = useSpotlight();
  return (
    <Screen scroll edges={['top']} contentClassName="px-5 pb-12" onPullHold={spotlight?.open}>
      <TabHeader title={title} subtitle={subtitle} />
      {children}
    </Screen>
  );
};
