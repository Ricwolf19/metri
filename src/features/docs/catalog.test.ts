import { describe, expect, it } from 'vitest';

import { docNeighbours, docsByCategory, glossaryDoc, orderDocs } from './catalog';
import type { DocCategory, DocSection } from './types';

const doc = (id: string, category: DocCategory, order: number): DocSection => ({
  id,
  category,
  order,
  title: id,
  description: `About ${id}.`,
  tags: [id],
  body: `${id} body.`,
});

describe('orderDocs', () => {
  // The web's sections in its order, the web's guides by their order, then the app's own.
  it("reads in the web's section order, then each guide's order", () => {
    const docs = [
      doc('glossary', 'glossary', 1),
      doc('app-conventions', 'getting-started', 101),
      doc('tdee', 'nutrition', 2),
      doc('welcome', 'getting-started', 1),
      doc('macros', 'nutrition', 1),
    ];
    expect(orderDocs(docs).map((d) => d.id)).toEqual([
      'welcome',
      'app-conventions',
      'macros',
      'tdee',
      'glossary',
    ]);
  });

  it('groups by section and leaves an empty one out', () => {
    const groups = docsByCategory([
      doc('welcome', 'getting-started', 1),
      doc('sleep', 'recovery', 1),
    ]);
    expect(groups.map((g) => g.category)).toEqual(['getting-started', 'recovery']);
  });
});

describe('docNeighbours', () => {
  const docs = orderDocs([
    doc('welcome', 'getting-started', 1),
    doc('metri-app', 'getting-started', 3),
    doc('macros', 'nutrition', 1),
  ]);

  it('pages inside a section and stops at its ends', () => {
    expect(docNeighbours(docs, 'welcome')).toEqual({ prev: null, next: docs[1] });
    expect(docNeighbours(docs, 'metri-app')).toEqual({ prev: docs[0], next: null });
    expect(docNeighbours(docs, 'macros')).toEqual({ prev: null, next: null });
    expect(docNeighbours(docs, 'nope')).toEqual({ prev: null, next: null });
  });
});

describe('glossaryDoc', () => {
  const meta = {
    id: 'glossary',
    category: 'glossary' as const,
    order: 1,
    title: 'Glossary',
    description: 'Terms.',
    tags: ['glossary'],
  };

  it('sorts the web terms and the app terms into one table, accents ignored', () => {
    const body = glossaryDoc(
      meta,
      [
        { term: 'TDEE', meaning: 'All you burn.' },
        { term: 'Énfasis', meaning: 'A stress.' },
        { term: '1RM', meaning: 'One rep.' },
        { term: 'Per hand', meaning: 'One dumbbell.' },
      ],
      'es',
    ).body;
    expect(body.split('\n')).toEqual([
      '| Término | Significado |',
      '| --- | --- |',
      '| **1RM** | One rep. |',
      '| **Énfasis** | A stress. |',
      '| **Per hand** | One dumbbell. |',
      '| **TDEE** | All you burn. |',
    ]);
  });

  it('keeps a pipe in a definition from splitting its cell', () => {
    const body = glossaryDoc(meta, [{ term: 'A|B', meaning: 'x | y' }], 'en').body;
    expect(body).toContain('| **A\\|B** | x \\| y |');
  });
});
