import { useEffect, useState } from 'react';

import { cooldownEnd, secondsLeft, startCooldown } from './cooldown';

/**
 * A button's wait before it may send again: `left` whole seconds (0 = ready),
 * ticking once a second while it runs, and `start(seconds)` to begin one. The
 * end lives in `cooldown.ts`, so a screen opened again keeps the wait.
 */
export const useCooldown = (key: string) => {
  const [until, setUntil] = useState(() => cooldownEnd(key));
  const [now, setNow] = useState(() => Date.now());
  const left = secondsLeft(until, now);
  const running = left > 0;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const start = (seconds: number) => {
    setUntil(startCooldown(key, seconds));
    setNow(Date.now());
  };

  return { left, start };
};
