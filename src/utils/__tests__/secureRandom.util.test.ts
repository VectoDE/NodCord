import { secureRng } from '@/utils/secureRandom.util';
import { sample, shuffle } from '@/utils/array.util';
import { randomFloat, randomInt } from '@/utils/number.util';

describe('secureRng', () => {
  it('returns values in [0, 1)', () => {
    for (let i = 0; i < 200; i++) {
      const value = secureRng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('does not repeat the same value in a short run', () => {
    const values = new Set(Array.from({ length: 50 }, () => secureRng()));
    expect(values.size).toBe(50);
  });
});

describe('random helpers with the secure default generator', () => {
  it('randomInt stays inside the inclusive range', () => {
    for (let i = 0; i < 200; i++) {
      const value = randomInt(3, 7);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(7);
    }
  });

  it('randomFloat stays inside the range and honours an injected generator', () => {
    expect(randomFloat(10, 20, () => 0.5)).toBe(15);
    for (let i = 0; i < 100; i++) {
      const value = randomFloat(-1, 1);
      expect(value).toBeGreaterThanOrEqual(-1);
      expect(value).toBeLessThan(1);
    }
  });

  it('sample and shuffle keep every element and honour an injected generator', () => {
    expect(sample(['a', 'b', 'c'], () => 0)).toBe('a');
    expect(sample([], () => 0)).toBeUndefined();
    const shuffled = shuffle([1, 2, 3, 4, 5]);
    expect([...shuffled].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });
});
