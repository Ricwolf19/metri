import { describe, expect, it } from 'vitest';

import { getDocById } from '@/features/docs';

import { docTeaser, guidesFor, PHASE_GUIDES, suggestedGuides } from './guides';

describe('the guides Home suggests', () => {
  // A card that opens a missing doc opens an empty page.
  it('names guides that exist in both languages', () => {
    for (const [phase, ids] of Object.entries(PHASE_GUIDES)) {
      expect(ids.length, phase).toBeGreaterThanOrEqual(2);
      for (const id of ids) {
        expect(getDocById('en', id), `${phase} -> ${id}`).not.toBeNull();
        expect(getDocById('es', id), `${phase} -> ${id} (es)`).not.toBeNull();
      }
    }
  });

  it('reads for the phase running, and starts a lifter with none at the beginning', () => {
    expect(guidesFor('cut', 0)).toEqual(['breaking-a-plateau', 'fat-loss-myths']);
    expect(guidesFor(null, 0)).toEqual(['choosing-your-phase', 'welcome']);
  });

  it('moves one guide along each day and shows the whole list within its length in days', () => {
    expect(guidesFor('cut', 1)).toEqual(['fat-loss-myths', 'adaptive-thermogenesis']);
    // The end of the list wraps to its start.
    expect(guidesFor('cut', 3)).toEqual(['weight-tracking', 'breaking-a-plateau']);
    const seen = new Set(Array.from({ length: 4 }, (_, day) => guidesFor('bulk', day)).flat());
    expect([...seen].sort()).toEqual([...PHASE_GUIDES.bulk].sort());
  });

  it('resolves them as docs in the language asked for', () => {
    const [first] = suggestedGuides('maintain', 0, 'es');
    expect(first.id).toBe('diet-quality');
    expect(first.title).toBe(getDocById('es', 'diet-quality')?.title);
  });
});

describe('docTeaser', () => {
  it('takes the first paragraph of prose, markdown dropped and links kept as words', () => {
    const body = [
      'Stalls are **normal**. The deficit closes — see [adaptive thermogenesis](/docs/x).',
      '',
      '## Next',
      '',
      'More text.',
    ].join('\n');
    expect(docTeaser(body)).toBe(
      'Stalls are normal. The deficit closes — see adaptive thermogenesis.',
    );
  });

  it('skips a heading, a list or a table that opens the body', () => {
    const body = ['## Why', '', '- one', '- two', '', '| a | b |', '', 'The point is `this`.'].join(
      '\n',
    );
    expect(docTeaser(body)).toBe('The point is this.');
  });

  it('stops at the first sentence when it says enough on its own', () => {
    const first = 'A calculated diet is a hypothesis about your body, and not yet a verdict on it.';
    expect(docTeaser(`${first} A second sentence follows here.`)).toBe(first);
  });

  it('cuts a long opening at a word, never mid-word', () => {
    const long = `${'word '.repeat(80).trim()}.`;
    const teaser = docTeaser(long);
    expect(teaser.length).toBeLessThanOrEqual(221);
    expect(teaser.endsWith('word…')).toBe(true);
  });

  // Every guide the carousel can show opens on a sentence, in both languages.
  it('gives every suggested guide a plain opening in both languages', () => {
    const ids = new Set(Object.values(PHASE_GUIDES).flat());
    for (const locale of ['en', 'es'] as const) {
      for (const id of ids) {
        const teaser = docTeaser(getDocById(locale, id)?.body ?? '');
        expect(teaser.length, `${locale} ${id}`).toBeGreaterThan(20);
        expect(teaser, `${locale} ${id}`).not.toMatch(/[*#|[\]`]/);
      }
    }
  });
});
