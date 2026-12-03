/**
 * The name an account signs up with, checked as metrifitness.com checks it
 * (`lib/auth/display-name.ts` there, which refuses it with `INVALID_NAME` or
 * `NAME_TOO_LONG`). A port, so the form says what is wrong before the request
 * and in the person's language: change both sides together.
 *
 * A sign-up form is a known spam relay (a bot signs a victim's address up with
 * an ad as the name), so the server filters links, addresses, markup and
 * invisible characters. It is not a profanity filter.
 */

/** Longest name accepted, the cap metrifitness.com applies at sign-up and in settings. */
export const DISPLAY_NAME_MAX = 100;

type NameProblem = 'empty' | 'too_long' | 'control' | 'markup' | 'email' | 'link' | 'formula';

export type NameCheck = { ok: true; name: string } | { ok: false; problem: NameProblem };

/** C0 and C1 controls, zero-width space, word joiners, the BOM, line and
 * paragraph separators, and the bidi marks, embeddings, overrides and isolates.
 * The zero-width joiner and non-joiner stay allowed (emoji sequences, Persian
 * and Indic names need them). */
const CONTROL_RE =
  /[\u0000-\u001F\u007F-\u009F\u200B\u200E\u200F\u2028\u2029\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/;

/** Angle brackets: no name needs them, and they are what markup is made of. */
const MARKUP_RE = /[<>]/;

const EMAIL_LIKE_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

/** Endings a mail client turns into a link, or a spammer favours. Real
 * top-level domains only, so "Dr. Smith" or "J.R.R. Tolkien" never match. */
const LINK_TLDS = `
  com net org info biz io co me ly gg tv cc ws to su ru cn tk ml ga cf gq pw
  top xyz site online shop store club live link click app dev vip win bet loan
  work icu buzz cyou sbs bond fun space website tech pro mobi eu uk us de fr it
  es nl pl tr br mx ar in id ph vn jp kr ca au ua
`
  .trim()
  .split(/\s+/)
  .join('|');

const LINK_RES = [
  // Any scheme: http://, https://, hxxp://, ftp://
  /[a-z][a-z0-9+.-]*:\/\//i,
  /(?:^|[^a-z0-9])www\d{0,3}\./i,
  // A host with a path: t.me/x, bit.ly/x
  /[a-z0-9-]+\.[a-z]{2,}\/\S/i,
  // A bare domain on a known ending: spam.com, deals.shop.xyz
  new RegExp(`(?:^|[^a-z0-9-])(?:[a-z0-9-]+\\.)*[a-z0-9-]{2,}\\.(?:${LINK_TLDS})(?![a-z0-9])`, 'i'),
];

/** A leading =, + , - or @ makes a spreadsheet read the cell as a formula
 * (the admin list exports to CSV). No one's name starts with one. */
const FORMULA_RE = /^[=+\-@]/;

/** The address's local part, which the app sends as the name when none is
 * given. It belongs to the address owner, so it skips the link checks. */
const localPart = (email: string | undefined): string | null =>
  email === undefined ? null : (email.trim().toLowerCase().split('@')[0] ?? null);

/** Trim and check a display name: the trimmed name to send, or the first problem found. */
export const checkDisplayName = (raw: string, email?: string): NameCheck => {
  const name = raw.trim();
  if (!name) return { ok: false, problem: 'empty' };
  if (name.length > DISPLAY_NAME_MAX) return { ok: false, problem: 'too_long' };
  if (CONTROL_RE.test(name)) return { ok: false, problem: 'control' };
  if (MARKUP_RE.test(name)) return { ok: false, problem: 'markup' };
  if (name.toLowerCase() === localPart(email)) return { ok: true, name };
  if (EMAIL_LIKE_RE.test(name)) return { ok: false, problem: 'email' };
  if (LINK_RES.some((re) => re.test(name))) return { ok: false, problem: 'link' };
  if (FORMULA_RE.test(name)) return { ok: false, problem: 'formula' };
  return { ok: true, name };
};
