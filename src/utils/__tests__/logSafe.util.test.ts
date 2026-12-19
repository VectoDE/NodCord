import { logSafe } from '@/utils/logSafe.util';

describe('logSafe', () => {
  it('removes line breaks and control characters', () => {
    expect(logSafe('a\r\nb')).toBe('a  b');
    expect(logSafe('x\u0000y\u001b[31mz\u2028')).toBe('xy[31mz');
  });

  it('removes bidi and zero-width characters', () => {
    expect(logSafe('a\u200bb\u200fc\u202ed\u2066e\u2069f\ufeffg')).toBe('abcdefg');
  });

  it('stringifies non-strings and handles nullish values', () => {
    expect(logSafe(42)).toBe('42');
    expect(logSafe(undefined)).toBe('');
    expect(logSafe(null)).toBe('');
  });

  it('truncates long values', () => {
    expect(logSafe('a'.repeat(10), 4)).toBe('aaaa…');
  });
});
