import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import { useOpenKey } from '@/components/form';
import { Sheet } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { isTabHref } from '@/features/quick-actions/items';
import { exercisesQuery } from '@/features/training/exercises.repo';
import { tFor, useI18n, useT } from '@/i18n';

import { spotlightSources } from './catalog';
import { SpotlightContext } from './context';
import { readRecentPicks, rememberPick } from './recent';
import { hitKey, type SpotlightHit, type SpotlightSources } from './search';
import { SpotlightPalette } from './SpotlightPalette';

/** The palette's one stop: tall, so results never resize the sheet under the finger. */
const STOPS = ['92%'];

/**
 * The spotlight: one sheet that searches everything the app can do and open,
 * raised by a pull at the top of a tab (`Screen` `onPullHold`) or, for a screen
 * reader, the Search action on the menu's gear. Sources are read once per open
 * — small tables and static lists — so typing never touches SQLite. A pick is
 * remembered for the next open; a tab is
 * switched to, never pushed (`isTabHref`: a push stacked a second tab tree).
 */
export const SpotlightProvider = ({ children }: { children: ReactNode }) => {
  const t = useT();
  const { locale } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [sources, setSources] = useState<SpotlightSources | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  // A fresh palette per open: an empty field, the list at its top.
  const openKey = useOpenKey(visible);
  // One pick per open: the sheet stays pressable through its fall, so a double
  // tap on a row pushed its screen twice.
  const picked = useRef(false);

  const open = useCallback(() => {
    picked.current = false;
    const exercises = user ? exercisesQuery(user.id).all() : [];
    const other = tFor(locale === 'es' ? 'en' : 'es');
    setSources(spotlightSources(t, other, locale, exercises));
    setRecent(readRecentPicks());
    setVisible(true);
  }, [user, locale, t]);

  const close = () => setVisible(false);
  const pick = (hit: SpotlightHit) => {
    if (picked.current) return;
    picked.current = true;
    rememberPick(hitKey(hit));
    close();
    if (isTabHref(hit.href)) router.navigate(hit.href);
    else router.push(hit.href);
  };

  const value = useMemo(() => ({ open }), [open]);

  return (
    <SpotlightContext.Provider value={value}>
      {children}
      {/* A fixed stop that fills: the sheet must not resize as results come and
          go under the finger, and its field sits at its bottom. */}
      <Sheet visible={visible} onClose={close} title={t('menu.search')} snapPoints={STOPS} fill>
        {sources ? (
          <SpotlightPalette
            key={openKey}
            visible={visible}
            sources={sources}
            recent={recent}
            onPick={pick}
          />
        ) : null}
      </Sheet>
    </SpotlightContext.Provider>
  );
};
