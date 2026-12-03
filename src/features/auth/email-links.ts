import { authClient } from './auth-client';
import { rejection, retryAfterProbe } from './auth-errors';
import { normalizeEmail } from './credentials';

/**
 * The email the app can ask metri.info to send again. It answers the same
 * whether or not the address has an account (Better Auth replies
 * `{ status: true }` either way), so the screen words its confirmation the
 * same way: "if…, a link is on its way".
 */

/** Cooldown keys (`useCooldown`): one per email kind, since the server counts per IP, not per address. */
export const VERIFY_COOLDOWN = 'verify';

/** A new confirmation link for an address that signed up and never opened the first (each lasts an hour). */
export const sendVerificationLink = async (email: string): Promise<void> => {
  const probe = retryAfterProbe();
  const res = await authClient.sendVerificationEmail({
    email: normalizeEmail(email),
    fetchOptions: probe.fetchOptions,
  });
  if (res.error) throw rejection(res.error, probe.seconds());
};
