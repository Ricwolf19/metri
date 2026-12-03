import type { Locale } from '@/i18n';

import { authClient } from './auth-client';
import { rejection, retryAfterProbe } from './auth-errors';
import { normalizeEmail } from './credentials';

/**
 * The two emails the app can ask metrifitness.com to send again. Both answer the
 * same whether or not the address has an account (Better Auth replies
 * `{ status: true }` either way), so the screens word their confirmation the
 * same way: "if…, a link is on its way".
 */

/** Cooldown keys (`useCooldown`): one per email kind, since the server counts per IP, not per address. */
export const VERIFY_COOLDOWN = 'verify';
export const RESET_COOLDOWN = 'reset';

/**
 * metrifitness.com's page that sets the new password (its `resetPassword` route),
 * where the emailed link lands. Relative, so it resolves against the server
 * that sent it (`API_URL`, a preview in a dev build). A path the app relies on:
 * metrifitness.com keeps it, or redirects it.
 */
export const resetPasswordPath = (locale: Locale): string =>
  locale === 'es' ? '/es/restablecer-contrasena' : '/reset-password';

/** A new confirmation link for an address that signed up and never opened the first (each lasts an hour). */
export const sendVerificationLink = async (email: string): Promise<void> => {
  const probe = retryAfterProbe();
  const res = await authClient.sendVerificationEmail({
    email: normalizeEmail(email),
    fetchOptions: probe.fetchOptions,
  });
  if (res.error) throw rejection(res.error, probe.seconds());
};

/** A link to choose a new password, opened on metrifitness.com in the app's language. */
export const sendResetLink = async (email: string, locale: Locale): Promise<void> => {
  const probe = retryAfterProbe();
  const res = await authClient.requestPasswordReset({
    email: normalizeEmail(email),
    redirectTo: resetPasswordPath(locale),
    fetchOptions: probe.fetchOptions,
  });
  if (res.error) throw rejection(res.error, probe.seconds());
};
