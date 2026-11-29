import { describe, expect, it } from 'vitest';

import { interpolate } from './interpolate';

describe('interpolate', () => {
  it('writes a number slot in the style: a total handed to t reads like the rest', () => {
    const template = 'We lifted {volume} {unit}';
    expect(interpolate(template, { volume: 23000, unit: 'lb' }, 'comma-point')).toBe(
      'We lifted 23,000 lb',
    );
    expect(interpolate(template, { volume: 23000, unit: 'lb' }, 'point-comma')).toBe(
      'We lifted 23.000 lb',
    );
    expect(interpolate('{n} kg', { n: 2.5 }, 'space-comma')).toBe('2,5 kg');
  });

  it('leaves text, an unknown slot and a template with no vars alone', () => {
    expect(interpolate('Since {year}', { year: '2026' }, 'comma-point')).toBe('Since 2026');
    expect(interpolate('{a} and {b}', { a: 'x' }, 'comma-point')).toBe('x and {b}');
    expect(interpolate('Done', undefined, 'point-comma')).toBe('Done');
  });

  it('fills a slot only from the vars handed in, never from what an object inherits', () => {
    expect(interpolate('{constructor} {toString}', {}, 'comma-point')).toBe(
      '{constructor} {toString}',
    );
  });
});
