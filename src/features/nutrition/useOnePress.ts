import { useRef } from 'react';

/**
 * A press that writes and then leaves runs ONCE: a double tap, or a second press before the
 * screen has gone, wrote everything twice (the root's Forms rule). The gate stays shut after
 * the write — what was logged is logged, even if leaving is then held up (an unsaved-changes
 * dialog) — and reopens only when the write throws.
 */
export const useOnePress = () => {
  const done = useRef(false);
  return (write: () => void) => {
    if (done.current) return;
    done.current = true;
    try {
      write();
    } catch (e) {
      done.current = false;
      throw e;
    }
  };
};
