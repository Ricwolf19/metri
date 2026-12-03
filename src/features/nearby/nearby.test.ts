import { describe, expect, it } from 'vitest';

import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import { isNearbyPlace, mapsSearchUrl, NEARBY_COPY, NEARBY_PLACES } from './nearby';

describe('mapsSearchUrl', () => {
  it('builds the keyless Maps URLs search', () => {
    expect(mapsSearchUrl('gyms near me')).toBe(
      'https://www.google.com/maps/search/?api=1&query=gyms%20near%20me',
    );
  });

  it('encodes accents and anything that would break the query string', () => {
    expect(mapsSearchUrl('gimnasios cerca de mí')).toBe(
      'https://www.google.com/maps/search/?api=1&query=gimnasios%20cerca%20de%20m%C3%AD',
    );
    expect(new URL(mapsSearchUrl('a&b=c #d')).searchParams.get('query')).toBe('a&b=c #d');
  });
});

describe('isNearbyPlace', () => {
  it('accepts every place and nothing else', () => {
    for (const place of NEARBY_PLACES) expect(isNearbyPlace(place)).toBe(true);
    expect(isNearbyPlace('castle')).toBe(false);
    expect(isNearbyPlace(undefined)).toBe(false);
  });
});

describe('NEARBY_COPY', () => {
  it.each(NEARBY_PLACES)('names and searches %s in both languages', (place) => {
    for (const dictionary of [en, es]) {
      expect(dictionary[NEARBY_COPY[place].label].trim()).not.toBe('');
      expect(dictionary[NEARBY_COPY[place].query].trim()).not.toBe('');
    }
  });

  // The web searches the same words, so a place reads the same on both surfaces.
  it('searches what metrifitness.com searches', () => {
    expect(en[NEARBY_COPY.gym.query]).toBe('gyms near me');
    expect(es[NEARBY_COPY.gym.query]).toBe('gimnasios cerca de mí');
    expect(en[NEARBY_COPY.nutritionist.query]).toBe('registered dietitian near me');
    expect(es[NEARBY_COPY.supplements.query]).toBe('tienda de suplementos cerca de mí');
  });
});
