import { useState } from 'react';

import { FadeInUp } from '@/components/ui';
import { settings } from '@/lib/storage';

import { useAppUpdate } from '../useAppUpdate';
import { UpdateCard } from './UpdateCard';
import { UpdatePrompt } from './UpdatePrompt';

/**
 * An update on Home, in its two faces: offered once as a popup when the app
 * opens (`UpdatePrompt`), then kept as the card at the top of the page until
 * it is installed or hidden for its version (the next one shows again). One
 * `useAppUpdate` feeds both, so the day's release check runs once.
 */
export const HomeUpdate = ({ userId }: { userId: string }) => {
  const update = useAppUpdate();
  const [dismissed, setDismissed] = useState(() => settings.getReleaseDismissed());
  const card = update && dismissed !== update.release.version ? update : null;

  const dismiss = (version: string) => {
    settings.setReleaseDismissed(version);
    setDismissed(version);
  };

  return (
    <>
      <UpdatePrompt
        userId={userId}
        apkVersion={update?.kind === 'apk' ? update.release.version : null}
      />
      {card ? (
        <FadeInUp>
          <UpdateCard
            update={card}
            onDismiss={() => dismiss(card.release.version)}
            className="mb-4"
          />
        </FadeInUp>
      ) : null}
    </>
  );
};
