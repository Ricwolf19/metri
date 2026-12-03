import { describe, expect, it } from 'vitest';

import {
  AuthRejectedError,
  authErrorProblem,
  isExpectedRefusal,
  readRetryAfter,
  rejection,
  retryAfterProbe,
} from './auth-errors';

const refused = (status: number, code: string | null = null, retryAfter: number | null = null) =>
  new AuthRejectedError(status, code, 'server words', retryAfter);

describe('authErrorProblem', () => {
  it.each([
    ['INVALID_EMAIL_OR_PASSWORD', 401, 'password', 'auth.errSignIn'],
    ['INVALID_EMAIL', 400, 'email', 'auth.errEmail'],
    ['EMAIL_NOT_VERIFIED', 403, 'form', 'auth.errEmailNotVerified'],
    ['PASSWORD_TOO_SHORT', 400, 'password', 'auth.errPassword'],
    ['PASSWORD_TOO_LONG', 400, 'password', 'auth.errPasswordLong'],
    // metrifitness.com's sign-up gate (`lib/auth/sign-up-gate.ts`).
    ['INVALID_NAME', 400, 'displayName', 'auth.errNameInvalid'],
    ['NAME_TOO_LONG', 400, 'displayName', 'auth.errNameLong'],
  ])('maps %s to its own line, under its field', (code, status, field, key) => {
    expect(authErrorProblem(refused(status, code), 'auth.errSignUp')).toEqual({ field, key });
  });

  it('never says an address already has an account', () => {
    for (const code of ['USER_ALREADY_EXISTS', 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL']) {
      expect(authErrorProblem(refused(422, code), 'auth.errSignUp')).toEqual({
        field: 'form',
        key: 'auth.errSignUp',
      });
    }
  });

  it('gives the wait a 429 asked for, in the unit that reads', () => {
    const at = (seconds: number | null) =>
      authErrorProblem(refused(429, null, seconds), 'auth.errGeneric');
    expect(at(null)).toEqual({ field: 'form', key: 'auth.errRateLimit' });
    expect(at(45)).toEqual({ field: 'form', key: 'auth.errRateLimitSeconds', vars: { n: 45 } });
    expect(at(60)).toEqual({ field: 'form', key: 'auth.errRateLimitMinutes', vars: { n: 1 } });
    expect(at(61)).toEqual({ field: 'form', key: 'auth.errRateLimitMinutes', vars: { n: 2 } });
    // A wait long enough to be told in hours.
    expect(at(6 * 3600 - 10)).toEqual({
      field: 'form',
      key: 'auth.errRateLimitHours',
      vars: { n: 6 },
    });
  });

  it("falls back to the flow's own line for a 5xx or a code it doesn't know", () => {
    expect(authErrorProblem(refused(500, 'INVALID_EMAIL'), 'auth.errSignUp')).toEqual({
      field: 'form',
      key: 'auth.errSignUp',
    });
    expect(authErrorProblem(refused(400, 'SOMETHING_NEW'), 'auth.errGeneric').key).toBe(
      'auth.errGeneric',
    );
    expect(authErrorProblem(refused(403, 'captcha_failed'), 'auth.errSignUp').key).toBe(
      'auth.errSignUp',
    );
  });

  it('tells a lost connection apart from a refusal', () => {
    expect(authErrorProblem(new TypeError('fetch failed: offline'), 'auth.errGeneric')).toEqual({
      field: 'form',
      key: 'auth.errNetwork',
    });
    expect(authErrorProblem(new Error('boom'), 'auth.errGeneric').key).toBe('auth.errGeneric');
  });
});

describe('isExpectedRefusal', () => {
  it('is a 4xx answer: never reported', () => {
    expect(isExpectedRefusal(refused(401, 'INVALID_EMAIL_OR_PASSWORD'))).toBe(true);
    expect(isExpectedRefusal(refused(429))).toBe(true);
  });

  it('reports a 5xx, a captcha refusal (the app skips the captcha) and anything thrown', () => {
    expect(isExpectedRefusal(refused(500))).toBe(false);
    expect(isExpectedRefusal(refused(403, 'captcha_failed'))).toBe(false);
    expect(isExpectedRefusal(new Error('crash'))).toBe(false);
  });
});

describe('the wait a refusal asks for', () => {
  const headers = (entries: Record<string, string>) => new Headers(entries);

  it("reads Better Auth's X-Retry-After, or the standard Retry-After", () => {
    expect(readRetryAfter(headers({ 'X-Retry-After': '120' }))).toBe(120);
    expect(readRetryAfter(headers({ 'Retry-After': '30' }))).toBe(30);
    expect(readRetryAfter(headers({}))).toBeNull();
    expect(readRetryAfter(headers({ 'Retry-After': 'Wed, 21 Oct 2026 07:28:00 GMT' }))).toBeNull();
    expect(readRetryAfter(headers({ 'X-Retry-After': '0' }))).toBeNull();
  });

  it('carries it from the fetch hook onto the rejection', () => {
    const probe = retryAfterProbe();
    expect(probe.seconds()).toBeNull();
    probe.fetchOptions.onError({
      response: new Response('{}', { status: 429, headers: { 'X-Retry-After': '90' } }),
    });
    const error = rejection({ status: 429, message: 'Too many requests.' }, probe.seconds());
    expect(error).toBeInstanceOf(AuthRejectedError);
    expect(error).toMatchObject({ status: 429, code: null, retryAfter: 90 });
  });
});
