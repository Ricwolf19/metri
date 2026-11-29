import { describe, expect, it } from 'vitest';

import { isNearbyPlace } from '@/features/nearby/nearby';
import { fold } from '@/lib/text';

import { en } from './content/en';
import { es } from './content/es';
import { searchDocs } from './index';

describe('knowledge base parity', () => {
  it('keeps the same id sequence in both languages', () => {
    expect(es.map((d) => d.id)).toEqual(en.map((d) => d.id));
  });

  it('has unique ids, non-empty bodies and lowercase tags', () => {
    for (const docs of [en, es]) {
      const ids = docs.map((d) => d.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const d of docs) {
        expect(d.body.trim().length, d.id).toBeGreaterThan(40);
        expect(d.tags.length, d.id).toBeGreaterThan(0);
        for (const tag of d.tags) expect(tag, d.id).toBe(tag.toLowerCase());
      }
    }
  });

  it('only links to docs that exist', () => {
    const ids = new Set(en.map((d) => d.id));
    for (const docs of [en, es]) {
      for (const d of docs) {
        for (const m of d.body.matchAll(/\]\((?:\/es)?\/docs\/([a-z0-9-]+)\)/g)) {
          expect(ids.has(m[1]), `${d.id} -> ${m[1]}`).toBe(true);
        }
      }
    }
  });

  // The light/dark picker was removed on 2026-10-20; the app guide went on offering it.
  it('never sends anyone to the removed appearance setting', () => {
    for (const d of [...en, ...es]) expect(d.body, d.id).not.toMatch(/Appearance|Apariencia/);
  });

  // Starting a program asks for training days only since 2026-11-16 (the hour is the
  // lifter's, the reminder's time is set in Notifications); the guides went on promising one.
  it('never promises a time per split', () => {
    for (const d of [...en, ...es])
      expect(d.body, d.id).not.toMatch(
        /weekday\s+(and|or)\s+time|time per split|una hora por split|el día [yo]\s+la hora/,
      );
  });

  // The avatar opens the sync panel: settings and notifications sit behind the gear
  // of a tab's header, and the guides went on sending people to the avatar for them.
  it('never sends anyone to the avatar for settings', () => {
    for (const d of [...en, ...es])
      expect(d.body, d.id).not.toMatch(
        /behind your avatar|your avatar\. Here|profile from the avatar|detrás de tu avatar|tu avatar\. Aquí|perfil desde el avatar/,
      );
  });

  // A `/nearby/<place>` link opens a Maps search; an unknown place opens nothing
  // (there is no web page to fall back to), and the two languages point to the
  // same places, as the web's guides do.
  it('links only to places near you that it knows, the same in both languages', () => {
    const places = (docs: typeof en) =>
      Object.fromEntries(
        docs.map((d) => [
          d.id,
          [...d.body.matchAll(/\]\((?:\/es)?\/nearby\/([^)\s]*)\)/g)].map((m) => m[1]),
        ]),
      );
    const [enPlaces, esPlaces] = [places(en), places(es)];
    for (const [id, list] of [...Object.entries(enPlaces), ...Object.entries(esPlaces)])
      for (const place of list) expect(isNearbyPlace(place), `${id} -> ${place}`).toBe(true);
    expect(esPlaces).toEqual(enPlaces);
    // Also proves the matcher still finds them.
    expect(Object.values(enPlaces).flat()).toEqual(
      expect.arrayContaining(['gym', 'sporting-goods', 'supplements']),
    );
  });
});

describe('searchDocs', () => {
  it('ranks a title hit above a body hit and is accent-insensitive', () => {
    const [first] = searchDocs(es, 'maximo');
    expect(first.id).toBe('when-to-test-rm');
  });

  it('returns the same ranking from the folded cache as from a fresh array', () => {
    const fresh = searchDocs([...en], 'protein').map((d) => d.id);
    expect(searchDocs(en, 'protein').map((d) => d.id)).toEqual(fresh);
    expect(searchDocs(en, 'protein').map((d) => d.id)).toEqual(fresh);
  });
});

describe('glossary', () => {
  const terms = (docs: typeof en): string[] =>
    [...(docs.find((d) => d.id === 'glossary')?.body ?? '').matchAll(/^\| \*\*(.+?)\*\*/gm)].map(
      (m) => m[1],
    );

  it('lists its terms alphabetically in both languages', () => {
    for (const docs of [en, es]) {
      const folded = terms(docs).map(fold);
      expect(folded).toEqual([...folded].sort());
    }
  });

  // The session's blue tag names "Unilateral"; the weight sheet's number is per hand.
  it('defines what a unilateral lift and a per-hand weight are', () => {
    expect(terms(en)).toEqual(expect.arrayContaining(['Unilateral', 'Per hand']));
    expect(terms(es)).toEqual(expect.arrayContaining(['Unilateral', 'Por mano']));
  });
});
