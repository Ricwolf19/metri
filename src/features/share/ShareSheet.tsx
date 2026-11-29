import { useOpenKey } from '@/components/form';
import { Sheet } from '@/components/ui';

import type { SessionShareData } from './models';
import { ShareComposer } from './ShareComposer';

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
