import { describe, expect, it } from 'vitest';

import {
  SYNC_PAUSED_CODE,
  SyncAuthError,
  SyncNoSessionError,
  SyncPausedError,
  classifySyncFailure,
  readErrorCode,
  syncFailure,
} from './errors';

describe('syncFailure', () => {
  it('marks a rejected session terminal so the cycle stops instead of looping', () => {
    expect(syncFailure('push', 401)).toBeInstanceOf(SyncAuthError);
    expect(syncFailure('pull', 403)).toBeInstanceOf(SyncAuthError);
    expect(new SyncAuthError(401).status).toBe(401);
  });

  it('keeps every other status retryable, with the status in the message', () => {
    const failure = syncFailure('push', 500);
    expect(failure).not.toBeInstanceOf(SyncAuthError);
    expect(failure.message).toBe('push failed (500)');
    expect(syncFailure('pull', 429).message).toBe('pull failed (429)');
  });

  // metrifitness.com pauses its endpoints for maintenance with a 503 and a stable code:
  // an answer, not an auth failure (it would sign nobody out) nor a 503 to report.
  it('reads the server’s maintenance pause as a pause, not a refusal or a failure', () => {
    for (const stage of ['push', 'pull'] as const) {
      const paused = syncFailure(stage, 503, SYNC_PAUSED_CODE);
      expect(paused).toBeInstanceOf(SyncPausedError);
      expect(paused).not.toBeInstanceOf(SyncAuthError);
    }
  });

  it('keeps a bare 503, or the code on another status, an ordinary failure', () => {
    expect(syncFailure('push', 503)).not.toBeInstanceOf(SyncPausedError);
    expect(syncFailure('push', 503, 'sync_failed').message).toBe('push failed (503)');
    expect(syncFailure('pull', 500, SYNC_PAUSED_CODE)).not.toBeInstanceOf(SyncPausedError);
  });
});

describe('readErrorCode', () => {
  const answer = (json: () => Promise<unknown>) => ({ json });

  it('reads the error code of a JSON refusal', async () => {
    expect(await readErrorCode(answer(async () => ({ error: 'sync_paused' })))).toBe('sync_paused');
  });

  it('answers null for a body that is not JSON or carries no code', async () => {
    expect(
      await readErrorCode(
        answer(async () => {
          throw new SyntaxError('Unexpected token <');
        }),
      ),
    ).toBeNull();
    expect(await readErrorCode(answer(async () => ({ error: 503 })))).toBeNull();
    expect(await readErrorCode(answer(async () => null))).toBeNull();
    expect(await readErrorCode(answer(async () => 'sync_paused'))).toBeNull();
  });
});

describe('SyncNoSessionError', () => {
  // A cold session store is not the server refusing us: treating the two alike
  // disabled sync for the whole process after one unlucky launch.
  it('is not a refusal, so the caller can retry', () => {
    const noSession = new SyncNoSessionError();
    expect(noSession).not.toBeInstanceOf(SyncAuthError);
    expect(noSession.name).toBe('SyncNoSessionError');
  });
});

describe('classifySyncFailure', () => {
  it.each([
    ['a maintenance pause is its own answer', new SyncPausedError(), 'paused'],
    ['the server’s pause too', syncFailure('pull', 503, SYNC_PAUSED_CODE), 'paused'],
    ['a refused session stops the loop', new SyncAuthError(401), 'refused'],
    ['a cold session store is not a surprise', new SyncNoSessionError(), 'no_session'],
    ['a dead network is expected', new Error('fetch failed: Unable to resolve host'), 'offline'],
    ['a 500 still reports', syncFailure('pull', 500), 'error'],
    ['anything unknown reports', 'boom', 'error'],
  ] as const)('%s', (_label, failure, kind) => {
    expect(classifySyncFailure(failure)).toBe(kind);
  });
});
