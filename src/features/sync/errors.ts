import { isNetworkFailure } from '@/lib/network-errors';

/**
 * The cycle was refused for a reason retrying cannot fix: the session is gone
 * (expired cookie, signed out elsewhere, deleted account) or the plan no longer
 * carries the sync entitlement. The caller stops instead of looping every
 * foreground, and `revalidate` clears a dead session on the next check.
 */
export class SyncAuthError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`sync unauthorized (${status})`);
    this.name = 'SyncAuthError';
    this.status = status;
  }
}

/** The session store had nothing to send yet — retryable, unlike the server's own refusal. */
export class SyncNoSessionError extends Error {
  constructor() {
    super('sync has no session cookie yet');
    this.name = 'SyncNoSessionError';
  }
}

/**
 * Sync is paused for maintenance: the app's own switch (`paused.ts`) or the server's
 * answer to it. Not a refused session (the account is fine) and not a failure (nothing
 * broke), so it is never reported and never retried in a loop — the state just reads paused.
 */
export class SyncPausedError extends Error {
  constructor() {
    super('sync is paused for maintenance');
    this.name = 'SyncPausedError';
  }
}

/** The stable code metrifitness.com's sync endpoints answer with while paused (a 503). */
export const SYNC_PAUSED_CODE = 'sync_paused';

export type SyncFailureKind = 'paused' | 'refused' | 'no_session' | 'offline' | 'error';

/**
 * What a failed cycle means for the caller: `paused` and `refused` stop the loop,
 * `no_session` and `offline` are expected outcomes that wait and retry, and
 * only `error` is a surprise worth telemetry. A cold session store reported as
 * an error once filled Sentry with "has no session cookie yet".
 */
export const classifySyncFailure = (e: unknown): SyncFailureKind =>
  e instanceof SyncPausedError
    ? 'paused'
    : e instanceof SyncAuthError
      ? 'refused'
      : e instanceof SyncNoSessionError
        ? 'no_session'
        : isNetworkFailure(e)
          ? 'offline'
          : 'error';

/**
 * 401/403 are terminal, a 503 carrying `sync_paused` is the server's maintenance pause,
 * and every other status is worth another cycle. `code` is the `error` of the JSON body
 * (`readErrorCode`): a bare 503 (a platform hiccup) stays an ordinary failure.
 */
export const syncFailure = (stage: 'push' | 'pull', status: number, code?: string | null): Error =>
  status === 503 && code === SYNC_PAUSED_CODE
    ? new SyncPausedError()
    : status === 401 || status === 403
      ? new SyncAuthError(status)
      : new Error(`${stage} failed (${status})`);

/** The `error` code of a refusal's JSON body, or null when there is none to read. */
export const readErrorCode = async (res: Pick<Response, 'json'>): Promise<string | null> => {
  try {
    const body: unknown = await res.json();
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
      return body.error;
    }
    return null;
  } catch {
    return null;
  }
};
