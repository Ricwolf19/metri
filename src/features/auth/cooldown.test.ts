import { describe, expect, it } from 'vitest';

import { clock, cooldownEnd, RESEND_COOLDOWN_S, secondsLeft, startCooldown } from './cooldown';

describe('the resend cooldown', () => {
  it('waits a minute between link emails', () => {
    expect(RESEND_COOLDOWN_S).toBe(60);
  });

  it('counts whole seconds down to zero', () => {
    const now = 1_000_000;
    const until = startCooldown('test:count', 60, now);
    expect(secondsLeft(until, now)).toBe(60);
    expect(secondsLeft(until, now + 59_001)).toBe(1);
    expect(secondsLeft(until, now + 60_000)).toBe(0);
    expect(secondsLeft(until, now + 90_000)).toBe(0);
  });

  it('outlives the screen that started it', () => {
    const until = startCooldown('test:keep', 60, 5_000);
    expect(cooldownEnd('test:keep')).toBe(until);
    expect(cooldownEnd('test:never-started')).toBe(0);
  });

  it('never shortens a longer wait (a 429 asked for an hour)', () => {
    const now = 10_000;
    const hour = startCooldown('test:longer', 3600, now);
    expect(startCooldown('test:longer', 60, now + 1000)).toBe(hour);
  });
});

describe('clock', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [60, '1:00'],
    [725, '12:05'],
    [3600, '1:00:00'],
    [21_599, '5:59:59'],
  ])('%i s reads %s', (seconds, text) => {
    expect(clock(seconds)).toBe(text);
  });
});
