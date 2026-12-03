import { describe, expect, it, vi } from 'vitest';

// `@/lib/env` reads `expo-constants`, which needs the React Native globals.
vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));

const { WEB_URL } = await import('@/lib/env');
const { seedSeenNews, WHATS_NEW, whatsNewList } = await import('./whats-new');

type Item = (typeof WHATS_NEW)[number];

const item = (id: string, date: string): Item => ({
  id,
  kind: 'app',
  date,
  copy: { en: { title: id, body: id }, es: { title: id, body: id } },
});

describe("what's new, in order", () => {
  it('lists the newest first, and a day keeps its curated order', () => {
    const items = [
      item('older', '2026-11-29'),
      item('first-of-day', '2026-12-02'),
      item('second-of-day', '2026-12-02'),
      item('middle', '2026-12-01'),
    ];
    expect(whatsNewList(items).map((i) => i.id)).toEqual([
      'first-of-day',
      'second-of-day',
      'middle',
      'older',
    ]);
  });

  it('counts all but the newest as seen before the inbox is ever opened', () => {
    const items = [item('older', '2026-11-29'), item('newest', '2026-12-02')];
    expect(seedSeenNews(items)).toEqual(['older']);
  });
});

describe('the shipped list', () => {
  it('is written newest first, so a new item goes on top', () => {
    expect(whatsNewList().map((i) => i.id)).toEqual(WHATS_NEW.map((i) => i.id));
  });

  it('keys every item once, on a real day', () => {
    expect(new Set(WHATS_NEW.map((i) => i.id)).size).toBe(WHATS_NEW.length);
    for (const i of WHATS_NEW) expect(i.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('says every item in both languages', () => {
    for (const i of WHATS_NEW) {
      for (const locale of ['en', 'es'] as const) {
        expect(i.copy[locale].title.trim()).not.toBe('');
        expect(i.copy[locale].body.trim()).not.toBe('');
      }
      expect(i.copy.es.title).not.toBe(i.copy.en.title);
    }
  });

  it('opens metrifitness.com, in each language, for a web item', () => {
    for (const i of WHATS_NEW.filter((x) => x.kind === 'web')) {
      expect(i.version).toBeUndefined();
      expect(i.link && 'url' in i.link).toBe(true);
      if (i.link && 'url' in i.link) {
        expect(i.link.url.en.startsWith(WEB_URL)).toBe(true);
        expect(i.link.url.es.startsWith(`${WEB_URL}/es`)).toBe(true);
      }
    }
  });
});
