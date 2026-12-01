import { describe, expect, it, vi } from 'vitest';

// `@/lib/env` reads `expo-constants`, which needs the React Native globals.
vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));

const { WEB_URL } = await import('@/lib/env');
const { downloadPageUrl, quizUrl, roadmapUrl } = await import('./links');

describe("the website's pages, in the app's language", () => {
  it.each([
    ['download', downloadPageUrl, '/download', '/es/descargar'],
    ['knowledge check', quizUrl, '/quiz', '/es/test'],
    ['roadmap', roadmapUrl, '/roadmap', '/es/ruta'],
  ] as const)('the %s', (_, url, en, es) => {
    expect(url('en')).toBe(`${WEB_URL}${en}`);
    expect(url('es')).toBe(`${WEB_URL}${es}`);
  });
});
