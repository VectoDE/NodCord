import { generateCorrelationId, isValidCorrelationId } from '@/middlewares/logging.middleware';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

describe('correlation ids', () => {
  it('generates 32 hex characters and does not repeat', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateCorrelationId()));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{32}$/);
  });

  it('accepts short token-like client ids', () => {
    expect(isValidCorrelationId('abc-123_DEF.456')).toBe(true);
  });

  it('rejects ids that could inject log lines or fields', () => {
    expect(isValidCorrelationId('abc\ndef')).toBe(false);
    expect(isValidCorrelationId('abc def')).toBe(false);
    expect(isValidCorrelationId('')).toBe(false);
    expect(isValidCorrelationId('a'.repeat(129))).toBe(false);
    expect(isValidCorrelationId(undefined)).toBe(false);
    expect(isValidCorrelationId(['abc'])).toBe(false);
  });
});
