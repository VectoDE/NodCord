jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  prisma: { apiKey: { create: jest.fn() }, systemSetting: { findMany: jest.fn() } },
  default: { apiKey: { create: jest.fn() }, systemSetting: { findMany: jest.fn() } },
}));

import { resolveExpiry } from '@/api/controllers/apiKeyIssue.controller';

describe('apiKeyIssue expiry', () => {
  it('resolves expiry from the configured default validity', () => {
    const before = Date.now();
    const expiry = resolveExpiry(undefined, 10);
    expect(expiry).not.toBeNull();
    expect(expiry!.getTime()).toBeGreaterThanOrEqual(before + 10 * 24 * 60 * 60 * 1000);
    expect(resolveExpiry('not-a-date', 10)).toBeNull();
    expect(resolveExpiry(new Date(Date.now() - 1000).toISOString(), 10)).toBeNull();
  });
});
