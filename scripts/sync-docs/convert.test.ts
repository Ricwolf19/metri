import { describe, expect, it } from 'vitest';

import {
  appBrand,
  exportName,
  mdxToMarkdown,
  parseFrontmatter,
  sourcesSection,
  templateLiteral,
  type ConvertContext,
} from './convert';

const FEATURES: Record<string, string> = { rest: 'The rest timer runs in the shade.' };
const PLACES: Record<string, string> = { gym: 'Gyms' };

const ctx: ConvertContext = {
  callout: { tip: 'Tip', info: 'Note', warning: 'Warning' },
  appLabel: 'In the app',
  appFeature: (f) => {
    if (!FEATURES[f]) throw new Error(`unknown feature ${f}`);
    return FEATURES[f];
  },
  nearby: {
    title: 'Near you',
    note: 'Opens Google Maps. Metri never sees where you are.',
    label: (p) => {
      if (!PLACES[p]) throw new Error(`unknown place ${p}`);
      return PLACES[p];
    },
  },
  calcForPath: (path) =>
    ({ '/tools/1rm-calculator': 'onerm', '/es/herramientas/calculadora-1rm': 'onerm' })[path],
};

const convert = (mdx: string) => mdxToMarkdown(mdx, ctx, 'test.mdx');

describe('parseFrontmatter', () => {
  const source = [
    '---',
    'title: "Sleep"',
    'description: "How much, and why."',
    'category: "recovery"',
    'tags: ["Sleep", "deload"]',
    'order: 2',
    'updatedAt: "2026-11-16"',
    '---',
    '',
    'Body.',
  ].join('\n');

  it('reads the fields and lowercases the tags', () => {
    const { meta, content } = parseFrontmatter(source, 'x.mdx');
    expect(meta).toEqual({
      title: 'Sleep',
      description: 'How much, and why.',
      category: 'recovery',
      tags: ['sleep', 'deload'],
      order: 2,
    });
    expect(content).toBe('\nBody.');
  });

  it('names the file when a field is missing or unreadable', () => {
    expect(() => parseFrontmatter('---\ntitle: "x"\n---\n', 'a.mdx')).toThrow(/a\.mdx/);
    expect(() => parseFrontmatter('---\ntitle: bare words\n---\n', 'b.mdx')).toThrow(/b\.mdx/);
    expect(() => parseFrontmatter('no frontmatter', 'c.mdx')).toThrow(/c\.mdx/);
  });
});

describe('mdxToMarkdown', () => {
  it('turns a multi-line Callout into a labelled blockquote', () => {
    const mdx = ['<Callout type="tip">', '  First line', '  second line.', '</Callout>'].join('\n');
    expect(convert(mdx)).toBe('> **Tip:** First line\n> second line.');
  });

  it("keeps a Callout's paragraphs apart and reads a one-line Callout", () => {
    expect(convert('<Callout type="info">\n  One.\n\n  Two.\n</Callout>')).toBe(
      '> **Note:** One.\n>\n> Two.',
    );
    expect(convert('<Callout type="warning">Stop.</Callout>')).toBe('> **Warning:** Stop.');
  });

  it('writes an AppCallout as the web feature sentence under the app label', () => {
    expect(convert('Text.\n\n<AppCallout feature="rest" />')).toBe(
      'Text.\n\n> **In the app:** The rest timer runs in the shade.',
    );
  });

  it('writes NearbyLinks as an in-app /nearby link with the web note', () => {
    expect(convert('<NearbyLinks place="gym" />')).toBe(
      '> **Near you:** [Gyms](/nearby/gym). Opens Google Maps. metri never sees where you are.',
    );
  });

  it('links a Term to the glossary and bolds a MuscleBadge', () => {
    expect(convert('A <Term id="rir">RIR</Term> for <MuscleBadge>chest</MuscleBadge>.')).toBe(
      'A [RIR](/docs/glossary) for **chest**.',
    );
  });

  it('rewrites guide and calculator links to the app routes, and leaves the rest', () => {
    expect(
      convert(
        '[a](/es/docs/tdee) [b](/tools/1rm-calculator) [c](/es/herramientas/calculadora-1rm) ' +
          '[d](/download) [e](https://example.com) [f](/tools/lb-to-kg-converter)',
      ),
    ).toBe(
      '[a](/docs/tdee) [b](/calculators/onerm) [c](/calculators/onerm) ' +
        '[d](/download) [e](https://example.com) [f](/tools/lb-to-kg-converter)',
    );
  });

  it('writes the brand as the app does, and leaves code fences alone', () => {
    const mdx = 'Metri works. Metri Home too.\n\n```\nMetri <Callout> {x}\n```';
    expect(convert(mdx)).toBe('metri works. Metri Home too.\n\n```\nMetri <Callout> {x}\n```');
  });

  it('collapses the blank lines a removed tag leaves', () => {
    expect(convert('A\n\n\n\nB')).toBe('A\n\nB');
  });

  // CommonMark's lazy continuation: a paragraph right under a quote joins it.
  it('keeps the paragraph written right under a box out of its quote', () => {
    expect(convert('<Callout type="tip">Hi.</Callout>\nNext.')).toBe('> **Tip:** Hi.\n\nNext.');
    expect(convert('<AppCallout feature="rest" />\nNext.')).toBe(
      '> **In the app:** The rest timer runs in the shade.\n\nNext.',
    );
  });

  it('keeps an autolink, which is markdown, not a tag', () => {
    expect(convert('See <https://example.com>.')).toBe('See <https://example.com>.');
  });

  it('fails, naming the file, on anything it cannot convert', () => {
    expect(() => convert('<Video src="x" />')).toThrow(/test\.mdx.*Video/);
    expect(() => convert('A {expression}.')).toThrow(/test\.mdx/);
    expect(() => convert('<Callout type="danger">x</Callout>')).toThrow(/danger/);
    expect(() => convert('<Callout type="tip">\nnever closed')).toThrow(/never closed/);
    expect(() => convert('<AppCallout feature="sleep" />')).toThrow(/sleep/);
    expect(() => convert('```\nopen fence')).toThrow(/fence/);
    expect(() => convert('<Callout type="tip">\n</Callout>')).toThrow(/test\.mdx.*empty/);
  });

  // JSX in MDX is any tag: the app's renderer draws no HTML, so a lowercase one fails too.
  it('fails on a lowercase tag the web renders and the app would print', () => {
    expect(() => convert('Line<br />break')).toThrow(/test\.mdx.*<br/);
    expect(() => convert('E = mc<sup>2</sup>')).toThrow(/<sup/);
  });
});

describe('the rest of the module', () => {
  it('lists citations as a last section, linking only those with a url', () => {
    expect(
      sourcesSection('Sources', [{ text: 'A. 2020.' }, { text: 'B.', url: 'https://b' }]),
    ).toBe('## Sources\n\n- A. 2020.\n- [B.](https://b)');
    expect(sourcesSection('Sources', [])).toBe('');
  });

  it('names a section export in camel case', () => {
    expect(exportName('getting-started')).toBe('gettingStarted');
    expect(exportName('training')).toBe('training');
  });

  it('writes a body as a template literal that prints it exactly', () => {
    const text = 'a `code` ${not} \\ back';
    expect(new Function(`return ${templateLiteral(text)};`)()).toBe(text);
  });

  it('keeps "Metri Home" a name', () => {
    expect(appBrand('Metri and Metri Home')).toBe('metri and Metri Home');
  });
});
