import { useOpenKey } from '@/components/form';
import { Sheet } from '@/components/ui';

import type { SessionShareData } from './models';
import { CardComposer, ShareComposer, type SharePage } from './ShareComposer';

/**
 * The one place a session card is composed and captured: the summary screen
 * and the day sheet hand it a session and open it; nothing else calls
 * `useShareCard` for a session. Each open starts on the summary style as a
 * story, the card the summary screen shows. The data is kept after closing, so
 * the sheet plays its fall with the card still in it.
 */
export const ShareSheet = ({
  data,
  visible,
  onClose,
}: {
  data: SessionShareData | null;
  visible: boolean;
  onClose: () => void;
}) => {
  const openKey = useOpenKey(visible);
  return (
    <Sheet visible={visible && data !== null} onClose={onClose}>
      {data ? <ShareComposer key={openKey} data={data} /> : null}
    </Sheet>
  );
};

/** Builds the pages in its own render: a Modal that is not up renders none of it. */
const LazyComposer = ({
  title,
  pages,
  actions,
}: {
  title: string;
  pages: () => SharePage[];
  actions?: React.ReactNode;
}) => <CardComposer title={title} pages={pages()} actions={actions} />;

/**
 * Any other card's sheet (a calculator's result, a day of food, a trend): the
 * same composer over the pages its caller builds. Each open starts on the
 * first page as a story; the card stays in it while the sheet falls, and
 * nothing is built while it is down.
 */
export const CardShareSheet = ({
  visible,
  onClose,
  title,
  pages,
  actions,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Read only while the sheet is up. */
  pages: () => SharePage[];
  actions?: React.ReactNode;
}) => {
  const openKey = useOpenKey(visible);
  return (
    <Sheet visible={visible} onClose={onClose}>
      <LazyComposer key={openKey} title={title} pages={pages} actions={actions} />
    </Sheet>
  );
};
