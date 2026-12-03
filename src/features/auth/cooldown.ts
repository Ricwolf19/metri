/**
 * How long before a link email may be asked for again. Each ask sends a mail
 * and spends one of the server's few per hour (3 an hour per IP for a resend
 * or a reset), so a button that answered every tap would burn them in seconds.
 */
export const RESEND_COOLDOWN_S = 60;

/**
 * When each cooldown ends (epoch ms), by what it guards (`verify:<email>`,
 * `reset:<email>`). Module memory on purpose: leaving the screen and coming
 * back keeps the wait, and a relaunch clears it — the server's own limit is the
 * real guard, this only keeps the button honest.
 */
const endsAt = new Map<string, number>();

/** Start (or extend) the cooldown for `key`; never shortens one already running. */
export const startCooldown = (key: string, seconds: number, now: number = Date.now()): number => {
  const until = Math.max(endsAt.get(key) ?? 0, now + seconds * 1000);
  endsAt.set(key, until);
  return until;
};

/** When `key`'s cooldown ends (0 if none was started). */
export const cooldownEnd = (key: string): number => endsAt.get(key) ?? 0;

/** Whole seconds left until `until`, 0 once it has passed. */
export const secondsLeft = (until: number, now: number): number =>
  until > now ? Math.ceil((until - now) / 1000) : 0;

const pad = (n: number): string => String(n).padStart(2, '0');

/** A wait as a countdown clock: "0:45", "12:05", "1:00:00". */
export const clock = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};
