import { describe, expect, it } from 'vitest';

import {
  canonicalCode,
  codeOfPackagedId,
  expandUpcE,
  gtinValid,
  lookupCodes,
  packagedId,
} from './barcode';

describe('gtinValid', () => {
  it('checks the GS1 check digit of an EAN-13, a UPC-A and an EAN-8', () => {
    expect(gtinValid('7501055300846')).toBe(true);
    expect(gtinValid('4006381333931')).toBe(true);
    expect(gtinValid('012345678905')).toBe(true);
    expect(gtinValid('75007614')).toBe(true);
  });

  it('refuses a wrong check digit, letters and short numbers', () => {
    expect(gtinValid('7501055300847')).toBe(false);
    expect(gtinValid('75007615')).toBe(false);
    expect(gtinValid('750105530084a')).toBe(false);
    expect(gtinValid('1234567')).toBe(false);
    expect(gtinValid('')).toBe(false);
  });
});

describe('expandUpcE', () => {
  it('writes the zeros back where the last data digit says', () => {
    // Last digit 0–2: the manufacturer's third digit, then four zeros.
    expect(expandUpcE('04252614')).toBe('042100005264');
    // 3, 4 and 5–9.
    expect(expandUpcE('01234565')).toBe('012345000065');
    expect(expandUpcE('12345670')).toBe('123456000070');
  });

  it('refuses another number system, a wrong check digit or another length', () => {
    expect(expandUpcE('24252614')).toBeNull();
    expect(expandUpcE('04252615')).toBeNull();
    expect(expandUpcE('0425261')).toBeNull();
  });
});

describe('canonicalCode', () => {
  it('spells a UPC-A, an iOS-read UPC-A and a GTIN-14 as one EAN-13', () => {
    expect(canonicalCode('012345678905')).toBe('0012345678905');
    expect(canonicalCode('0012345678905')).toBe('0012345678905');
    expect(canonicalCode('00012345678905')).toBe('0012345678905');
  });

  it('keeps an EAN-8 as eight digits, also behind five zeros', () => {
    expect(canonicalCode('75007614')).toBe('75007614');
    expect(canonicalCode('0000075007614')).toBe('75007614');
  });

  it('writes a UPC-E that checks only as one as the UPC-A it stands for', () => {
    expect(canonicalCode('04252614')).toBe('0042100005264');
  });

  it('is one spelling whatever the leading zeros: canonical twice is canonical once', () => {
    expect(canonicalCode('000000000154')).toBe('00000154');
    expect(canonicalCode('0000000000154')).toBe('00000154');
    for (const raw of ['000000000154', '012345678905', '04252614', '01234565', '00012345678905']) {
      const once = canonicalCode(raw);
      expect(once && canonicalCode(once)).toBe(once);
    }
  });

  it('refuses what no package carries', () => {
    expect(canonicalCode('7501055300847')).toBeNull();
    expect(canonicalCode('17501055300843')).toBeNull();
    expect(canonicalCode('12345')).toBeNull();
    expect(canonicalCode('https://metrifitness.com')).toBeNull();
    expect(canonicalCode(' 7501055300846 ')).toBe('7501055300846');
  });
});

describe('lookupCodes', () => {
  it('gives one key for an unambiguous code', () => {
    expect(lookupCodes('7501055300846', 'ean13')).toEqual(['7501055300846']);
    expect(lookupCodes('012345678905', 'upc_a')).toEqual(['0012345678905']);
  });

  it('tries both readings of eight digits, the camera’s first', () => {
    expect(lookupCodes('01234565', 'ean8')).toEqual(['01234565', '0012345000065']);
    expect(lookupCodes('01234565', 'upc_e')).toEqual(['0012345000065', '01234565']);
  });

  it('has nothing to look up for a code that is no retail code', () => {
    expect(lookupCodes('metri:p2:abc')).toEqual([]);
    expect(lookupCodes('7501055300847')).toEqual([]);
  });
});

describe('packaged ids', () => {
  it('round-trips a code through the id a diary entry keeps', () => {
    expect(packagedId('7501055300846')).toBe('off:7501055300846');
    expect(codeOfPackagedId('off:7501055300846')).toBe('7501055300846');
  });

  it('reads no code from a catalogue slug, an own food or a non-canonical code', () => {
    expect(codeOfPackagedId('rice-white')).toBeNull();
    expect(codeOfPackagedId('off:7501055300847')).toBeNull();
    expect(codeOfPackagedId('off:012345678905')).toBeNull();
  });
});
