import { describe, expect, it } from 'vitest';

import { PROGRAM_SEEDS, isHomePreset, presetProgramAbout, presetProgramCopy } from './index';

const LOCALES = ['en', 'es'] as const;

/** Owner's call, 2026-12-02: a lead a card shows whole, about two lines on a phone. */
const LEAD_MAX = 110;

const sentences = (text: string) => text.split(/[.!?](?:\s|$)/).filter((s) => s.trim()).length;

describe.each(PROGRAM_SEEDS.map((seed) => [seed.id, seed] as const))(
  'the preset %s',
  (id, seed) => {
    it.each(LOCALES)('leads with one or two short sentences (%s)', (locale) => {
      const lead = presetProgramCopy(id, locale)?.description ?? '';
      expect(lead.length).toBeGreaterThan(0);
      expect(lead.length).toBeLessThanOrEqual(LEAD_MAX);
      expect(sentences(lead)).toBeLessThanOrEqual(2);
    });

    // The facts are copy, so they are held to the plan's own data.
    it.each(LOCALES)('names its days a week and its length among the facts (%s)', (locale) => {
      const facts = presetProgramAbout(id, locale)?.facts ?? [];
      const perWeek = new Set(seed.routines.map((r) => r.days.length));
      expect(perWeek.size).toBe(1);
      expect(facts.some((f) => f.startsWith(`${[...perWeek][0]} `))).toBe(true);
      expect(facts.some((f) => f.startsWith(`${seed.durationWeeks} `))).toBe(true);
    });

    it('says the same in both languages, part for part', () => {
      const [en, es] = LOCALES.map((locale) => presetProgramAbout(id, locale));
      expect(en && es).toBeTruthy();
      expect(es?.facts).toHaveLength(en?.facts.length ?? -1);
      expect(es?.more.runs).toHaveLength(en?.more.runs.length ?? -1);
      for (const about of [en, es]) {
        expect(about?.more.who).toBeTruthy();
        expect(about?.more.needs).toBeTruthy();
        expect(about?.more.runs.length).toBeGreaterThanOrEqual(2);
        // A home plan says plainly what dumbbells cannot build; a gym plan has nothing to add.
        expect(Boolean(about?.more.plainly)).toBe(isHomePreset(id));
      }
    });

    it('keeps the seed’s stored base in step with the English lead', () => {
      expect(seed.description).toBe(presetProgramCopy(id, 'en')?.description);
    });
  },
);

it('has no copy for a program that is not a preset', () => {
  expect(presetProgramAbout('mine', 'en')).toBeNull();
});
