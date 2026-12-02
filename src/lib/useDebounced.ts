import { useEffect, useState } from 'react';

/**
 * A search's text once it has held still for `ms` — the list re-filters after a pause in the
 * typing, not on every keystroke. Starting a search and clearing it land at once (derived during
 * render, like `useOpenKey`): the first letter shows its matches rather than everything for a
 * beat, and a cleared search never keeps the old results.
 */
export const useDebounced = (value: string, ms: number): string => {
  const [settled, setSettled] = useState(value);
  const crossing = (value === '') !== (settled === '');
  if (crossing) setSettled(value);
  useEffect(() => {
    if (value === settled) return;
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, settled, ms]);
  return crossing ? value : settled;
};
