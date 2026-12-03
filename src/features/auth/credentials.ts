import type { TranslationKey } from '@/i18n';

import { checkDisplayName, DISPLAY_NAME_MAX } from './display-name';

/**
 * The sign-in and sign-up fields as metrifitness.com takes them, checked before the
 * request so a refusal comes back in the person's language and under the field
 * it is about. The server stays the judge: its codes map through
 * `authErrorProblem` (`auth-errors.ts`) for anything this misses.
 */

/** Better Auth's password bounds on metrifitness.com (`PASSWORD_LENGTH` in `lib/auth/password.ts`). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** The longest address SMTP carries (RFC 5321); the field stops there. */
export const EMAIL_MAX = 254;

export { DISPLAY_NAME_MAX };

/** As the server stores it: no stray spaces, lowercase (Better Auth lowercases on sign-up). */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/** A plausible address: the server's own check is stricter and answers `INVALID_EMAIL`. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (email: string): boolean => {
  const normalized = normalizeEmail(email);
  return normalized.length <= EMAIL_MAX && EMAIL_RE.test(normalized);
};

/** A refusal shown under one field, or under the form's last field (`form`). */
export type FieldProblem<F extends string> = { field: F | 'form'; key: TranslationKey };

export type SignUpField = 'displayName' | 'email' | 'password' | 'confirm';

export type SignUpDraft = {
  displayName: string;
  email: string;
  password: string;
  confirm: string;
  acceptedTerms: boolean;
};

const NAME_KEY = { empty: 'auth.errName', too_long: 'auth.errNameLong' } as const;

/** The first thing wrong with a sign-up, in the form's order, or null. */
export const signUpProblem = (draft: SignUpDraft): FieldProblem<SignUpField> | null => {
  const name = checkDisplayName(draft.displayName, draft.email);
  if (!name.ok) {
    const key =
      name.problem === 'empty' || name.problem === 'too_long'
        ? NAME_KEY[name.problem]
        : 'auth.errNameInvalid';
    return { field: 'displayName', key };
  }
  if (!isEmail(draft.email)) return { field: 'email', key: 'auth.errEmail' };
  if (draft.password.length < PASSWORD_MIN) return { field: 'password', key: 'auth.errPassword' };
  if (draft.password.length > PASSWORD_MAX) {
    return { field: 'password', key: 'auth.errPasswordLong' };
  }
  if (draft.password !== draft.confirm) return { field: 'confirm', key: 'auth.errMismatch' };
  if (!draft.acceptedTerms) return { field: 'form', key: 'auth.errTerms' };
  return null;
};

export type SignInField = 'email' | 'password';

/**
 * The first thing wrong with a sign-in, or null. No minimum length here: a
 * password is checked against the account's own, and saying "too short" would
 * describe the rule instead of the attempt.
 */
export const signInProblem = (draft: {
  email: string;
  password: string;
}): FieldProblem<SignInField> | null => {
  if (!draft.email.trim() || !draft.password) return { field: 'form', key: 'auth.errEnterCreds' };
  if (!isEmail(draft.email)) return { field: 'email', key: 'auth.errEmail' };
  return null;
};
