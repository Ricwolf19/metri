import { describe, expect, it } from 'vitest';

import {
  EMAIL_MAX,
  isEmail,
  normalizeEmail,
  PASSWORD_MAX,
  PASSWORD_MIN,
  signInProblem,
  signUpProblem,
  type SignUpDraft,
} from './credentials';

const draft = (patch: Partial<SignUpDraft> = {}): SignUpDraft => ({
  displayName: 'Ana López',
  email: 'ana@example.com',
  password: 'correct horse',
  confirm: 'correct horse',
  acceptedTerms: true,
  ...patch,
});

describe('normalizeEmail', () => {
  it('trims and lowercases, as the server stores the address', () => {
    expect(normalizeEmail('  Ana.Lopez@Example.COM \n')).toBe('ana.lopez@example.com');
  });
});

describe('isEmail', () => {
  it.each(['ana@example.com', ' Ana@Example.com ', 'a.b+c@sub.example.mx'])('takes %j', (email) => {
    expect(isEmail(email)).toBe(true);
  });

  it.each(['', 'ana', 'ana@', 'ana@example', 'a na@example.com', '@example.com'])(
    'refuses %j',
    (email) => {
      expect(isEmail(email)).toBe(false);
    },
  );

  it(`refuses an address past ${EMAIL_MAX} characters`, () => {
    expect(isEmail(`${'a'.repeat(EMAIL_MAX)}@example.com`)).toBe(false);
  });
});

describe('signUpProblem', () => {
  it('passes a sign-up the server takes', () => {
    expect(signUpProblem(draft())).toBeNull();
  });

  // metrifitness.com's Better Auth takes 8\u2013128 (`PASSWORD_LENGTH`). The app once
  // asked for 6, so a 6- or 7-character password passed here and came back
  // from the server as a generic "could not create your account".
  it(`holds the password to the server's ${PASSWORD_MIN}\u2013${PASSWORD_MAX}`, () => {
    const at = (password: string) => signUpProblem(draft({ password, confirm: password }));
    expect(PASSWORD_MIN).toBe(8);
    expect(PASSWORD_MAX).toBe(128);
    expect(at('1234567')).toEqual({ field: 'password', key: 'auth.errPassword' });
    expect(at('12345678')).toBeNull();
    expect(at('x'.repeat(PASSWORD_MAX))).toBeNull();
    expect(at('x'.repeat(PASSWORD_MAX + 1))).toEqual({
      field: 'password',
      key: 'auth.errPasswordLong',
    });
  });

  it('keeps spaces in a password: the server does not trim it', () => {
    expect(signUpProblem(draft({ password: '  pass  ', confirm: '  pass  ' }))).toBeNull();
  });

  it('refuses the names the server refuses, under the name field', () => {
    expect(signUpProblem(draft({ displayName: '  ' }))).toEqual({
      field: 'displayName',
      key: 'auth.errName',
    });
    expect(signUpProblem(draft({ displayName: 'a'.repeat(101) }))).toEqual({
      field: 'displayName',
      key: 'auth.errNameLong',
    });
    for (const displayName of [
      'buy at deals.shop',
      '<b>x</b>',
      '=SUM(A1)',
      'me@x.co',
      'a\u202Eb',
    ]) {
      expect(signUpProblem(draft({ displayName }))).toEqual({
        field: 'displayName',
        key: 'auth.errNameInvalid',
      });
    }
  });

  it("lets the address's own local part through as the name", () => {
    expect(signUpProblem(draft({ displayName: 'ana.mx', email: 'Ana.MX@example.com' }))).toBeNull();
  });

  it('checks the fields in the order the form shows them', () => {
    expect(signUpProblem(draft({ email: 'nope' }))).toEqual({
      field: 'email',
      key: 'auth.errEmail',
    });
    expect(signUpProblem(draft({ confirm: 'something else' }))).toEqual({
      field: 'confirm',
      key: 'auth.errMismatch',
    });
    expect(signUpProblem(draft({ acceptedTerms: false }))).toEqual({
      field: 'form',
      key: 'auth.errTerms',
    });
    expect(signUpProblem(draft({ displayName: '', email: 'nope' }))?.field).toBe('displayName');
  });
});

describe('signInProblem', () => {
  it('asks for both fields', () => {
    expect(signInProblem({ email: ' ', password: 'x' })).toEqual({
      field: 'form',
      key: 'auth.errEnterCreds',
    });
    expect(signInProblem({ email: 'ana@example.com', password: '' })?.key).toBe(
      'auth.errEnterCreds',
    );
  });

  it('refuses a malformed address under the email field', () => {
    expect(signInProblem({ email: 'ana', password: 'x' })).toEqual({
      field: 'email',
      key: 'auth.errEmail',
    });
  });

  it('never judges the password length: the account has its own', () => {
    expect(signInProblem({ email: 'ana@example.com', password: 'short' })).toBeNull();
  });
});
