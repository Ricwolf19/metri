import type { useRouter } from 'expo-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { TFunction } from '@/i18n';
import { en } from '@/i18n/en';

// `react-native` ships Flow source that the node test runner cannot parse, and
// `expo-constants` (pulled in by `@/lib/env`) needs the RN globals. Both are
// stubbed so the resolution logic itself can be exercised as plain JS.
const { openURL } = vi.hoisted(() => ({ openURL: vi.fn(() => Promise.resolve(true)) }));

vi.mock('react-native', () => ({ Linking: { openURL } }));
vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));

const { WEB_URL } = await import('@/lib/env');
const { openContentLink } = await import('./openContentLink');

type Router = ReturnType<typeof useRouter>;

const push = vi.fn();
const router = { push } as unknown as Router;
/** The app in English: a `/nearby` search is worded in the app's language. */
const t: TFunction = (key) => en[key];

beforeEach(() => {
  push.mockClear();
  openURL.mockClear();
});

describe('in-app routes', () => {
  it('pushes the docs screen for a /docs/<slug> link', () => {
    openContentLink('/docs/progressive-overload', router, t);
    expect(push).toHaveBeenCalledWith({
      pathname: '/docs/[id]',
      params: { id: 'progressive-overload' },
    });
    expect(openURL).not.toHaveBeenCalled();
  });

  it('pushes the food card for a /food/<slug> link', () => {
    openContentLink('/food/oats', router, t);
    expect(push).toHaveBeenCalledWith({ pathname: '/food/[id]', params: { id: 'oats' } });
  });

  it('opens the website for a bare /docs with no slug', () => {
    openContentLink('/docs', router, t);
    expect(push).not.toHaveBeenCalled();
    expect(openURL).toHaveBeenCalledWith(`${WEB_URL}/docs`);
  });
});

describe('the locale prefix', () => {
  it('strips /es/ before resolving a docs link', () => {
    openContentLink('/es/docs/sobrecarga-progresiva', router, t);
    expect(push).toHaveBeenCalledWith({
      pathname: '/docs/[id]',
      params: { id: 'sobrecarga-progresiva' },
    });
  });

  it('does not strip a path that merely starts with the letters es', () => {
    openContentLink('/estimator/x', router, t);
    expect(push).not.toHaveBeenCalled();
    expect(openURL).toHaveBeenCalledWith(`${WEB_URL}/estimator/x`);
  });
});

describe('calculators', () => {
  it('opens the in-app calculator for a /calculators/<id> link', () => {
    openContentLink('/calculators/onerm', router, t);
    expect(push).toHaveBeenCalledWith({ pathname: '/calculators/[id]', params: { id: 'onerm' } });
    expect(openURL).not.toHaveBeenCalled();
  });

  // The site has no /calculators page: an unknown id must not fall back to it.
  it('opens nothing for a calculator the app does not have', () => {
    openContentLink('/calculators/lbkg', router, t);
    openContentLink('/calculators', router, t);
    expect(push).not.toHaveBeenCalled();
    expect(openURL).not.toHaveBeenCalled();
  });

  // sync-docs writes every calculator the app has as /calculators/<id>; a web
  // tool link left in a body is one the app lacks, and the site has it.
  it('opens a web calculator link on the site', () => {
    openContentLink('/es/herramientas/conversor-libras-kilos', router, t);
    expect(push).not.toHaveBeenCalled();
    expect(openURL).toHaveBeenCalledWith(`${WEB_URL}/es/herramientas/conversor-libras-kilos`);
  });
});

describe('sections', () => {
  it('opens a guide at the section a #fragment names', () => {
    openContentLink('/docs/tdee#from-bmr-to-tdee', router, t);
    expect(push).toHaveBeenCalledWith({
      pathname: '/docs/[id]',
      params: { id: 'tdee', section: 'from-bmr-to-tdee' },
    });
  });
});

describe('near you', () => {
  const GYMS = 'https://www.google.com/maps/search/?api=1&query=gyms%20near%20me';

  it('opens a Google Maps search for a /nearby/<place> link, in the app language', () => {
    openContentLink('/nearby/gym', router, t);
    expect(openURL).toHaveBeenCalledWith(GYMS);
    expect(push).not.toHaveBeenCalled();
  });

  it('strips /es/ first, like every other web path', () => {
    openContentLink('/es/nearby/gym', router, t);
    expect(openURL).toHaveBeenCalledWith(GYMS);
  });

  // The site has no /nearby page: an unknown place must not fall back to it.
  it('opens nothing for a place it does not know', () => {
    openContentLink('/nearby/castle', router, t);
    openContentLink('/nearby', router, t);
    expect(openURL).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});

describe('fallbacks', () => {
  it('sends a web tool link to the website instead of throwing', () => {
    expect(() => openContentLink('/tools/not-a-calculator', router, t)).not.toThrow();
    expect(push).not.toHaveBeenCalled();
    expect(openURL).toHaveBeenCalledWith(`${WEB_URL}/tools/not-a-calculator`);
  });

  it('keeps the original href — locale prefix included — when falling back', () => {
    openContentLink('/es/herramientas/calculadora-inventada', router, t);
    expect(openURL).toHaveBeenCalledWith(`${WEB_URL}/es/herramientas/calculadora-inventada`);
  });

  it('opens an absolute URL externally and never touches the router', () => {
    openContentLink('https://example.com/a?b=c#d', router, t);
    expect(openURL).toHaveBeenCalledWith('https://example.com/a?b=c#d');
    expect(push).not.toHaveBeenCalled();
  });

  it('opens a plain http URL externally too', () => {
    openContentLink('http://example.com', router, t);
    expect(openURL).toHaveBeenCalledWith('http://example.com');
    expect(push).not.toHaveBeenCalled();
  });

  it('hands a non-path scheme to the OS unchanged', () => {
    openContentLink('mailto:hola@metri.info', router, t);
    expect(openURL).toHaveBeenCalledWith('mailto:hola@metri.info');
    expect(push).not.toHaveBeenCalled();
  });

  it('swallows a rejected openURL — no browser is environmental, not a defect', async () => {
    openURL.mockRejectedValueOnce(new Error('no activity found'));
    expect(() => openContentLink('https://example.com', router, t)).not.toThrow();
    await Promise.resolve();
  });
});

describe('the return value', () => {
  it('is always false: the link is handled here and nothing else opens it', () => {
    const hrefs = [
      'https://example.com',
      'mailto:hola@metri.info',
      '/docs/progressive-overload',
      '/food/oats',
      '/calculators/onerm',
      '/calculators/lbkg',
      '/docs/tdee#from-bmr-to-tdee',
      '/tools/not-a-calculator',
      '/nearby/gym',
      '/nearby/castle',
      '/whatever',
    ];
    for (const href of hrefs) expect(openContentLink(href, router, t)).toBe(false);
  });
});
