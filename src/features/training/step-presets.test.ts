import { describe, expect, it } from 'vitest';

import type { TFunction } from '@/i18n';

import { readStepAction, restAmount, stepActions, stepSign } from './step-presets';

const t = ((key: string, vars?: { n?: number }) =>
  key === 'training.restMinutes' ? `${vars?.n} min` : `${vars?.n} s`) as TFunction;

describe('restAmount', () => {
  it('writes whole minutes as minutes and the rest as seconds', () => {
    expect(restAmount(15, t)).toBe('15 s');
    expect(restAmount(60, t)).toBe('1 min');
    expect(restAmount(90, t)).toBe('90 s');
    expect(restAmount(120, t)).toBe('2 min');
  });
});

describe('stepSign', () => {
  it('writes the typographic minus', () => {
    expect(stepSign(1)).toBe('+');
    expect(stepSign(-1)).toBe('−');
  });
});

describe('stepActions', () => {
  const label = { once: (n: number) => `+${n} once`, keep: (n: number) => `keep ${n}` };

  it('offers every other value once, then every other value as the preset', () => {
    expect(stepActions([1, 2.5, 5], 2.5, label)).toEqual([
      { name: 'once:1', label: '+1 once' },
      { name: 'once:5', label: '+5 once' },
      { name: 'keep:1', label: 'keep 1' },
      { name: 'keep:5', label: 'keep 5' },
    ]);
  });

  it('round-trips through readStepAction, decimals included', () => {
    for (const { name } of stepActions([0.5, 1.25, 10], 5, label)) {
      const read = readStepAction(name);
      expect(read).not.toBeNull();
      expect(`${read!.kind}:${read!.step}`).toBe(name);
    }
  });
});

describe('readStepAction', () => {
  it('ignores any other action', () => {
    expect(readStepAction('activate')).toBeNull();
    expect(readStepAction('longpress')).toBeNull();
    expect(readStepAction('once:')).toBeNull();
  });
});
