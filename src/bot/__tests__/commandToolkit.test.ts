import {
  convertUnit,
  dailyIndex,
  evaluateExpression,
  formatDurationMs,
  generatePassword,
  isBotOwner,
  parseColor,
  pickRandom,
  rpsOutcome,
  shipPercent,
  suspiciousFlags,
  toFullWidth,
  wordChainReply,
} from '@/bot/services/commandToolkit.service';

describe('evaluateExpression', () => {
  it('evaluates arithmetic with precedence and parentheses', () => {
    expect(evaluateExpression('2 + 3 * 4')).toBe(14);
    expect(evaluateExpression('(2 + 3) * 4')).toBe(20);
    expect(evaluateExpression('2 ^ 10')).toBe(1024);
    expect(evaluateExpression('-5 + 3')).toBe(-2);
    expect(evaluateExpression('-2^2')).toBe(-4);
    expect(evaluateExpression('(-2)^2')).toBe(4);
    expect(evaluateExpression('2^-2')).toBe(0.25);
    expect(evaluateExpression('10 % 3')).toBe(1);
    expect(evaluateExpression('1.5 * 2')).toBe(3);
  });

  it('rejects code, identifiers and division by zero', () => {
    expect(() => evaluateExpression('process.exit()')).toThrow();
    expect(() => evaluateExpression('1; 2')).toThrow();
    expect(() => evaluateExpression('1 / 0')).toThrow('Division by zero');
    expect(() => evaluateExpression('')).toThrow();
    expect(() => evaluateExpression('(1 + 2')).toThrow();
  });
});

describe('convertUnit', () => {
  it('converts length, mass and temperature', () => {
    expect(convertUnit(1, 'km', 'm')).toBe(1000);
    expect(convertUnit(1, 'mi', 'km')).toBeCloseTo(1.609344);
    expect(convertUnit(1000, 'g', 'kg')).toBe(1);
    expect(convertUnit(0, 'c', 'f')).toBe(32);
    expect(convertUnit(100, 'c', 'k')).toBeCloseTo(373.15);
    expect(convertUnit(5, 'm', 'm')).toBe(5);
  });

  it('rejects conversions between unit families', () => {
    expect(() => convertUnit(1, 'm', 'kg')).toThrow('different unit families');
    expect(() => convertUnit(1, 'c', 'm')).toThrow('different unit families');
  });
});

describe('parseColor', () => {
  it('parses hex and rgb colours', () => {
    const blurple = parseColor('#5865f2');
    expect(blurple.hex).toBe('#5865f2');
    expect(blurple.rgb).toEqual({ r: 88, g: 101, b: 242 });
    expect(parseColor('rgb(255, 0, 0)').hex).toBe('#ff0000');
    expect(parseColor('000000').hsl).toEqual({ h: 0, s: 0, l: 0 });
  });

  it('rejects invalid colours', () => {
    expect(() => parseColor('red')).toThrow();
    expect(() => parseColor('#12345')).toThrow();
    expect(() => parseColor('rgb(300, 0, 0)')).toThrow();
  });
});

describe('misc helpers', () => {
  it('picks deterministically with an injected rng', () => {
    expect(pickRandom(['a', 'b', 'c'], () => 0)).toBe('a');
    expect(pickRandom(['a', 'b', 'c'], () => 0.99)).toBe('c');
    expect(() => pickRandom([], () => 0)).toThrow();
  });

  it('dailyIndex is stable within a day and in range', () => {
    const morning = new Date('2026-12-25T01:00:00Z');
    const evening = new Date('2026-12-25T23:00:00Z');
    expect(dailyIndex('challenge', 10, morning)).toBe(dailyIndex('challenge', 10, evening));
    expect(dailyIndex('challenge', 10, morning)).toBeGreaterThanOrEqual(0);
    expect(dailyIndex('challenge', 10, morning)).toBeLessThan(10);
  });

  it('formats durations', () => {
    expect(formatDurationMs(0)).toBe('0s');
    expect(formatDurationMs(90_000)).toBe('1m 30s');
    expect(formatDurationMs(90_061_000)).toBe('1d 1h 1m 1s');
  });

  it('converts to full width', () => {
    expect(toFullWidth('Hi!')).toBe('Ｈｉ！');
  });

  it('generates passwords of the requested length', () => {
    expect(generatePassword(20)).toHaveLength(20);
    expect(generatePassword(8)).toHaveLength(8);
    expect(() => generatePassword(4)).toThrow();
    expect(() => generatePassword(200)).toThrow();
  });

  it('shipPercent is order-free and within 0-100', () => {
    expect(shipPercent('111', '222')).toBe(shipPercent('222', '111'));
    expect(shipPercent('111', '222')).toBeGreaterThanOrEqual(0);
    expect(shipPercent('111', '222')).toBeLessThanOrEqual(100);
  });

  it('rpsOutcome follows the rules', () => {
    expect(rpsOutcome('rock', 'scissors')).toBe('win');
    expect(rpsOutcome('rock', 'paper')).toBe('lose');
    expect(rpsOutcome('paper', 'paper')).toBe('draw');
  });

  it('wordChainReply answers with the last letter', () => {
    expect(wordChainReply('cat')?.reply).toBe('tiger');
    expect(wordChainReply('DOG')?.reply).toBe('guitar');
    expect(wordChainReply('a')).toBeNull();
    expect(wordChainReply('hello world')).toBeNull();
    expect(wordChainReply('abc123')).toBeNull();
  });

  it('suspiciousFlags explains its heuristics', () => {
    expect(
      suspiciousFlags({ accountAgeDays: 3, hasAvatar: false, roleCount: 0, joinedDaysAgo: 0 }),
    ).toHaveLength(4);
    expect(
      suspiciousFlags({ accountAgeDays: 400, hasAvatar: true, roleCount: 3, joinedDaysAgo: 90 }),
    ).toEqual([]);
  });

  it('isBotOwner fails closed without OWNER_ID', () => {
    const original = process.env['OWNER_ID'];
    delete process.env['OWNER_ID'];
    expect(isBotOwner('123')).toBe(false);
    process.env['OWNER_ID'] = '123';
    expect(isBotOwner('123')).toBe(true);
    expect(isBotOwner('456')).toBe(false);
    if (original === undefined) delete process.env['OWNER_ID'];
    else process.env['OWNER_ID'] = original;
  });
});
