import { describe, expect, it } from 'vitest';

import { checkDisplayName, DISPLAY_NAME_MAX } from './display-name';

// The cases of metrifitness.com's `lib/auth/display-name.test.ts`: the port must
// refuse exactly what the server refuses, or the form passes a name the
// server then turns down (or blocks one it would take).
const problem = (name: string, email?: string) => {
  const checked = checkDisplayName(name, email);
  return checked.ok ? null : checked.problem;
};

describe('checkDisplayName (a port of the server rule)', () => {
  it.each([
    'Ricardo',
    'Ana María López-García',
    'J.R.R. Tolkien',
    'Dr. Smith',
    "O'Brien",
    '忧郁高帅之人',
    'Ελένη',
    'محمد',
    'Zoë 💪',
    // An emoji sequence joined by U+200D (zero-width joiner) stays allowed.
    'Family 👨\u200D👩\u200D👧',
    'Kim Ly',
  ])('accepts a real name: %s', (name) => {
    expect(checkDisplayName(name)).toEqual({ ok: true, name });
  });

  it('trims, and sends the trimmed name', () => {
    expect(checkDisplayName('  Ricardo Tapia \n')).toEqual({ ok: true, name: 'Ricardo Tapia' });
  });

  it('refuses an empty name', () => {
    expect(problem('')).toBe('empty');
    expect(problem('   ')).toBe('empty');
  });

  it(`caps the name at ${DISPLAY_NAME_MAX} characters, after trimming`, () => {
    expect(problem('a'.repeat(DISPLAY_NAME_MAX))).toBeNull();
    expect(problem(`  ${'a'.repeat(DISPLAY_NAME_MAX)}  `)).toBeNull();
    expect(problem('a'.repeat(DISPLAY_NAME_MAX + 1))).toBe('too_long');
  });

  it.each([
    'Ricardo\nTapia',
    'tab\there',
    'nul\u0000byte',
    'zero\u200Bwidth',
    // A right-to-left override reverses how everything after it reads.
    '\u202Eevil',
    'isolate\u2066x\u2069',
    'b\uFEFFom',
  ])('refuses control and invisible characters: %j', (name) => {
    expect(problem(name)).toBe('control');
  });

  it.each(['<b>Boss</b>', 'a > b', '<script>'])('refuses markup: %s', (name) => {
    expect(problem(name)).toBe('markup');
  });

  it.each(['write to deals@spam.example', 'me@x.co'])('refuses an email address: %s', (name) => {
    expect(problem(name)).toBe('email');
  });

  it.each([
    'https://spam.example',
    'Visit http://x.y',
    'hxxp://obfuscated',
    'www.cheap-pills',
    'Go to WWW.Example',
    't.me/channel',
    'bit.ly/abc',
    'cheap-pills.com',
    'Buy at deals.shop now',
    'spam.RU',
    'free money at casino.bet!',
  ])('refuses a link: %s', (name) => {
    expect(problem(name)).toBe('link');
  });

  it.each(['=HYPERLINK(1)', '+1 555', '-2+3', '@handle'])(
    'refuses a leading spreadsheet formula character: %s',
    (name) => {
      expect(problem(name)).toBe('formula');
    },
  );

  it("lets the address's own local part through, as the server does", () => {
    expect(checkDisplayName('ana.mx', 'Ana.MX@example.com')).toEqual({ ok: true, name: 'ana.mx' });
    expect(checkDisplayName('ana.mx', '  ana.mx@example.com ')).toEqual({
      ok: true,
      name: 'ana.mx',
    });
    expect(problem('ana.mx', 'someone@example.com')).toBe('link');
  });

  it('still refuses control characters in a local part', () => {
    expect(problem('a\u202Eb', 'a\u202Eb@example.com')).toBe('control');
  });

  it('does not judge words: a rude name made of letters passes', () => {
    expect(checkDisplayName('Basarcamlan konusmayina minakodumun cocuklari').ok).toBe(true);
  });
});
