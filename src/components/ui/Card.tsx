import { View, type ViewProps } from 'react-native';

import { OnSurface } from './surface';

type Props = ViewProps & {
  padded?: boolean;
  /** `sunken` is the darker inset surface for code/formula blocks inside a card or screen. */
  surface?: 'raised' | 'sunken';
};

const EDGE = 'border-ink-600';
const FILL = { raised: 'bg-ink-800', sunken: 'bg-ink-850' } as const;

/**
 * One card drawn as slices: the edge, the raised fill and the card's own side
 * padding, for a virtualized list whose rows ARE the card (a list that scrolls
 * cannot sit inside a `Card`). The caller adds the top/bottom rounding.
 */
export const CARD_SLICE = `${EDGE} ${FILL.raised} px-5`;

/**
 * Row `index` of `count` as one slice of a card (`CARD_SLICE`, so the rows sit exactly where a
 * `Card` would put them): the first rounds the top, the last the bottom, each with a sliver of
 * padding at the card's own edge.
 */
export const cardSlice = (index: number, count: number): string =>
  [
    `border-x ${CARD_SLICE}`,
    index === 0 ? 'rounded-t-card border-t pt-1' : '',
    index === count - 1 ? 'rounded-b-card border-b pb-1' : '',
  ].join(' ');

/** A surface — the standard raised container on the ink background. */
export const Card = ({
  padded = true,
  surface = 'raised',
  className,
  children,
  ...rest
}: Props) => {
  return (
    <View
      className={[
        `w-full rounded-card border ${EDGE}`,
        FILL[surface],
        padded ? 'p-5' : '',
        className ?? '',
      ].join(' ')}
      {...rest}
    >
      {/* The fill is declared too: a strip's edge fade melts into this card. */}
      <OnSurface surface={surface}>{children}</OnSurface>
    </View>
  );
};
