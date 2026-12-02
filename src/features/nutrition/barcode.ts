/**
 * The codes printed on a package: EAN-13, EAN-8, UPC-A and UPC-E, all GS1 numbers with a check
 * digit. Pure, so the build script (`scripts/build-off-mx.ts`) and the scanner agree on one
 * spelling of every code: a scan and a stored code meet only when both are CANONICAL.
 *
 * Canonical is GTIN-13 for anything of 12 to 14 digits (a UPC-A gains the leading 0 iOS reads it
 * with; a GTIN-14 that starts with 0 loses it), the EAN-8 itself for one (also when written as
 * 13 digits behind five zeros), and the UPC-A a UPC-E stands for when the 8 digits only check as
 * a UPC-E.
 */

/** The GS1 check digit of `body` (every digit but the last): weights 3, 1, 3… from the right. */
const checkDigit = (body: string): number => {
  let sum = 0;
  for (let i = 0; i < body.length; i += 1) {
    const digit = body.charCodeAt(body.length - 1 - i) - 48;
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  return (10 - (sum % 10)) % 10;
};

const DIGITS = /^\d+$/;

/** True when `code` is all digits and its last one is the GS1 check digit of the rest. */
export const gtinValid = (code: string): boolean =>
  code.length >= 8 &&
  DIGITS.test(code) &&
  checkDigit(code.slice(0, -1)) === code.charCodeAt(code.length - 1) - 48;

/**
 * The 12-digit UPC-A a UPC-E stands for, or null when `code` is no valid UPC-E: 8 digits, a
 * number system of 0 or 1, six data digits whose last says where the zeros go, and the UPC-A's
 * own check digit (a UPC-E carries the check of the code it compresses, not its own).
 */
export const expandUpcE = (code: string): string | null => {
  if (code.length !== 8 || !DIGITS.test(code)) return null;
  const system = code[0];
  if (system !== '0' && system !== '1') return null;
  const [d1, d2, d3, d4, d5, d6] = code.slice(1, 7);
  let body: string;
  if (d6 === '0' || d6 === '1' || d6 === '2') body = `${d1}${d2}${d6}0000${d3}${d4}${d5}`;
  else if (d6 === '3') body = `${d1}${d2}${d3}00000${d4}${d5}`;
  else if (d6 === '4') body = `${d1}${d2}${d3}${d4}00000${d5}`;
  else body = `${d1}${d2}${d3}${d4}${d5}0000${d6}`;
  const upcA = `${system}${body}${code[7]}`;
  return gtinValid(upcA) ? upcA : null;
};

/** One code in its canonical spelling (see the module's note), or null when it is no valid
 * retail code at all: a typo, a store's internal number, a shipping case's GTIN-14. */
export const canonicalCode = (raw: string): string | null => {
  const code = raw.trim();
  if (!DIGITS.test(code)) return null;
  if (code.length === 14) return code[0] === '0' ? canonicalCode(code.slice(1)) : null;
  if (code.length === 13) {
    if (!gtinValid(code)) return null;
    // Leading zeros weigh nothing in the check digit: five of them hide an EAN-8.
    return code.startsWith('00000') ? code.slice(5) : code;
  }
  if (code.length === 12) return canonicalCode(`0${code}`);
  if (code.length === 8) {
    if (gtinValid(code)) return code;
    const upcA = expandUpcE(code);
    return upcA ? canonicalCode(upcA) : null;
  }
  return null;
};

/**
 * The canonical codes a scan may be stored under, the likeliest first. Eight digits can be an
 * EAN-8 or a UPC-E (both check out now and then), so both readings are tried, the one the camera
 * named (`type`) first.
 */
export const lookupCodes = (raw: string, type?: string): string[] => {
  const code = raw.trim();
  const canonical = canonicalCode(code);
  const upcA = code.length === 8 ? expandUpcE(code) : null;
  const keys = [canonical, upcA ? canonicalCode(upcA) : null].filter((k): k is string => k != null);
  if (type === 'upc_e') keys.reverse();
  return [...new Set(keys)];
};

/** What `food_logs.foodId` holds for a product of the bundled extract: `off:<code>`. */
const PACKAGED_PREFIX = 'off:';

export const packagedId = (code: string): string => `${PACKAGED_PREFIX}${code}`;

/** The code behind a packaged product's id, or null when `id` is not one (a catalogue slug, an
 * own food's id) or carries no valid code. */
export const codeOfPackagedId = (id: string): string | null => {
  if (!id.startsWith(PACKAGED_PREFIX)) return null;
  const code = id.slice(PACKAGED_PREFIX.length);
  return canonicalCode(code) === code ? code : null;
};
