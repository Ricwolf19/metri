import { createContext, useContext } from 'react';

/** What a screen may ask of the spotlight: to open it. */
export type Spotlight = { open: () => void };

/**
 * Kept apart from `SpotlightProvider` (which reads SQLite and the guides) so the
 * header's menu (its gear's Search action) and the tab frame can ask for it
 * without loading either.
 */
export const SpotlightContext = createContext<Spotlight | null>(null);

/** Null outside the tab shell: a screen then simply has no spotlight to open. */
export const useSpotlight = () => useContext(SpotlightContext);
