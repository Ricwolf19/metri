import { describe, expect, it, vi } from 'vitest';

import { MAX_REST_SECONDS, cappedRestEnd, restLeft, shiftRestEnd } from './rest-state';

// The module also exports the MMKV hook, which pulls in react-native.
vi.mock('react-native-mmkv', () => ({ useMMKVString: () => [undefined] }));
vi.mock('@/lib/storage', () => ({ SettingKeys: {}, storage: {} }));

const NOW = 1_000_000;

describe('shiftRestEnd', () => {
  it('extends a running rest from its own end', () => {
    expect(shiftRestEnd(NOW + 20_000, NOW, 30)).toBe(NOW + 50_000);
  });

  it('restarts from now when the rest already ended (a +30 s on a ringing alarm buys 30 s)', () => {
    expect(shiftRestEnd(NOW - 5_000, NOW, 30)).toBe(NOW + 30_000);
  });

  it('shortens a running rest that still has time left', () => {
    expect(shiftRestEnd(NOW + 90_000, NOW, -30)).toBe(NOW + 60_000);
  });

  it('reports the rest over when the reduction lands exactly on now', () => {
    expect(shiftRestEnd(NOW + 30_000, NOW, -30)).toBeNull();
  });

  it('reports the rest over when the reduction goes past now', () => {
    expect(shiftRestEnd(NOW + 10_000, NOW, -60)).toBeNull();
  });

  it('keeps the end untouched on a zero shift', () => {
    expect(shiftRestEnd(NOW + 10_000, NOW, 0)).toBe(NOW + 10_000);
  });

  // The countdown never reads past 5:00, from the screen or from the shade.
  it('never takes the countdown past the cap', () => {
    expect(MAX_REST_SECONDS).toBe(300);
    expect(shiftRestEnd(NOW + 280_000, NOW, 60)).toBe(NOW + 300_000);
    expect(shiftRestEnd(NOW + 300_000, NOW, 30)).toBe(NOW + 300_000);
    // A ringing alarm restarts from now, under the same cap.
    expect(shiftRestEnd(NOW - 5_000, NOW, 600)).toBe(NOW + 300_000);
  });

  it('never shortens with a "+" a rest an older build started above the cap', () => {
    expect(shiftRestEnd(NOW + 360_000, NOW, 30)).toBe(NOW + 360_000);
    expect(shiftRestEnd(NOW + 360_000, NOW, -30)).toBe(NOW + 330_000);
  });
});

describe('cappedRestEnd', () => {
  it("starts a plan's longer rest at the cap", () => {
    expect(cappedRestEnd(NOW, NOW + 360_000)).toBe(NOW + 300_000);
  });

  it('keeps a rest within the cap as planned', () => {
    expect(cappedRestEnd(NOW, NOW + 180_000)).toBe(NOW + 180_000);
    expect(cappedRestEnd(NOW, NOW + 300_000)).toBe(NOW + 300_000);
  });
});

describe('restLeft', () => {
  it('reads the seconds left over the whole rest', () => {
    expect(restLeft(NOW, NOW + 90_000, 90)).toBe(1);
    expect(restLeft(NOW, NOW + 90_000, 45)).toBe(0.5);
  });

  // A shortcut moves the end, never the start: the line re-reads against the new length.
  it('follows a rest that was extended or shortened', () => {
    expect(restLeft(NOW, NOW + 120_000, 60)).toBe(0.5);
    expect(restLeft(NOW, NOW + 60_000, 30)).toBe(0.5);
  });

  it('is empty once the rest is over, and never past full', () => {
    expect(restLeft(NOW, NOW + 90_000, 0)).toBe(0);
    expect(restLeft(NOW, NOW + 90_000, -5)).toBe(0);
    // The first tick can round up past the length.
    expect(restLeft(NOW, NOW + 90_000, 91)).toBe(1);
    expect(restLeft(NOW, NOW, 10)).toBe(0);
  });
});
