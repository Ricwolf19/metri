import type { TranslationKey } from '@/i18n';
import type { TVars } from '@/i18n/interpolate';
import { isNetworkFailure } from '@/lib/network-errors';

/**
 * The server answered, and said no: wrong password, an unconfirmed address, a
 * name it refuses, too many attempts. `code` is Better Auth's (or metrifitness.com's
 * sign-up gate's) stable code, which `authErrorProblem` turns into a translated
 * line; `message` is the server's English and never reaches the screen.
 */
export class AuthRejectedError extends Error {
  readonly status: number;
  readonly code: string | null;
  /** Seconds the server asked to wait before trying again (a 429), when it said. */
  readonly retryAfter: number | null;
  constructor(status: number, code: string | null, message: string, retryAfter: number | null) {
    super(message);
    this.name = 'AuthRejectedError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

/** What Better Auth's client hands back in `res.error`. */
type ClientError = { status?: number; code?: string; message?: string; statusText?: string };

/** `res.error` as an `AuthRejectedError`, with the wait the server asked for. */
export const rejection = (error: ClientError, retryAfter: number | null): AuthRejectedError =>
  new AuthRejectedError(
    error.status ?? 0,
    error.code ?? null,
    error.message || error.statusText || `HTTP ${error.status ?? 0}`,
    retryAfter,
  );

/**
 * Whole seconds to wait from a refusal's headers: Better Auth sends
 * `X-Retry-After` on a 429; a proxy in front may send the standard `Retry-After`.
 * Only a count of seconds is read (an HTTP date reads as unknown).
 */
export const readRetryAfter = (headers: Pick<Headers, 'get'>): number | null => {
  const raw = headers.get('X-Retry-After') ?? headers.get('Retry-After');
  if (!raw || !/^\d+$/.test(raw.trim())) return null;
  const seconds = Number(raw.trim());
  return seconds > 0 ? seconds : null;
};

/**
 * Fetch options for one auth call that note the wait a refusal asks for. The
 * client's `res.error` carries the body only, and Better Auth puts the wait in
 * a header.
 */
export const retryAfterProbe = () => {
  let seconds: number | null = null;
  return {
    fetchOptions: {
      onError: ({ response }: { response: Response }) => {
        seconds = readRetryAfter(response.headers);
      },
    },
    seconds: () => seconds,
  };
};

/**
 * A refusal that is an answer, not a defect: a 4xx from the server. Never
 * reported to telemetry (AGENTS.md: rejected credentials, 4xx only). A 5xx is
 * a defect, and so is `captcha_failed`: the app's sign-up skips the captcha,
 * so a captcha refusal means the server no longer recognised the app.
 */
export const isExpectedRefusal = (error: unknown): boolean =>
  error instanceof AuthRejectedError &&
  error.status >= 400 &&
  error.status < 500 &&
  error.code !== 'captcha_failed';

export type AuthField = 'displayName' | 'email' | 'password' | 'form';

export type AuthProblem = { field: AuthField; key: TranslationKey; vars?: TVars };

/**
 * Codes Better Auth 1.6 and metrifitness.com's sign-up gate answer with, and where
 * each shows. None says whether an address has an account: the server answers
 * an unknown address and a wrong password alike, and a sign-up or a resend for
 * an address that has one exactly as for a new one. `USER_ALREADY_EXISTS*`
 * only comes back if the server stops requiring verification; it still reads
 * as the generic refusal.
 */
const BY_CODE: Record<string, Omit<AuthProblem, 'vars'>> = {
  INVALID_EMAIL_OR_PASSWORD: { field: 'password', key: 'auth.errSignIn' },
  INVALID_PASSWORD: { field: 'password', key: 'auth.errSignIn' },
  USER_NOT_FOUND: { field: 'password', key: 'auth.errSignIn' },
  INVALID_EMAIL: { field: 'email', key: 'auth.errEmail' },
  EMAIL_NOT_VERIFIED: { field: 'form', key: 'auth.errEmailNotVerified' },
  PASSWORD_TOO_SHORT: { field: 'password', key: 'auth.errPassword' },
  PASSWORD_TOO_LONG: { field: 'password', key: 'auth.errPasswordLong' },
  INVALID_NAME: { field: 'displayName', key: 'auth.errNameInvalid' },
  NAME_TOO_LONG: { field: 'displayName', key: 'auth.errNameLong' },
};

/** Too many attempts, with the wait when the server gave one. */
const rateLimited = (retryAfter: number | null): AuthProblem => {
  if (retryAfter === null) return { field: 'form', key: 'auth.errRateLimit' };
  if (retryAfter < 60) {
    return { field: 'form', key: 'auth.errRateLimitSeconds', vars: { n: retryAfter } };
  }
  if (retryAfter < 60 * 60) {
    return {
      field: 'form',
      key: 'auth.errRateLimitMinutes',
      vars: { n: Math.ceil(retryAfter / 60) },
    };
  }
  return {
    field: 'form',
    key: 'auth.errRateLimitHours',
    vars: { n: Math.ceil(retryAfter / 3600) },
  };
};

/**
 * The translated line for a failed auth call and the field it belongs under.
 * `fallback` is the flow's own "that didn't work" for anything unrecognised
 * (a 5xx, a code a newer server adds). Server text is never shown.
 */
export const authErrorProblem = (error: unknown, fallback: TranslationKey): AuthProblem => {
  if (error instanceof AuthRejectedError) {
    if (error.status === 429) return rateLimited(error.retryAfter);
    const known = error.code ? BY_CODE[error.code] : undefined;
    if (known && error.status < 500) return known;
    return { field: 'form', key: fallback };
  }
  if (isNetworkFailure(error)) return { field: 'form', key: 'auth.errNetwork' };
  return { field: 'form', key: fallback };
};
