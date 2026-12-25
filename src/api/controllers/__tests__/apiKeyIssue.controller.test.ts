jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  prisma: { apiKey: { create: jest.fn() } },
  default: { apiKey: { create: jest.fn() } },
}));

import { resolveApiKeyIssueConfig, resolveExpiry } from '@/api/controllers/apiKeyIssue.controller';

describe('apiKeyIssue config', () => {
  it('uses defaults without env configuration', () => {
    expect(resolveApiKeyIssueConfig({})).toEqual({ defaultValidityDays: 90, maxNameLength: 100 });
  });

  it('reads issuance limits from the environment', () => {
    expect(
      resolveApiKeyIssueConfig({
        API_KEY_DEFAULT_VALIDITY_DAYS: '30',
        API_KEY_MAX_NAME_LENGTH: '50',
      }),
    ).toEqual({ defaultValidityDays: 30, maxNameLength: 50 });
  });

  it('falls back on invalid or out-of-range values', () => {
    expect(
      resolveApiKeyIssueConfig({
        API_KEY_DEFAULT_VALIDITY_DAYS: '0',
        API_KEY_MAX_NAME_LENGTH: '9999',
      }),
    ).toEqual({ defaultValidityDays: 90, maxNameLength: 100 });
    expect(resolveApiKeyIssueConfig({ API_KEY_DEFAULT_VALIDITY_DAYS: 'abc' })).toEqual({
      defaultValidityDays: 90,
      maxNameLength: 100,
    });
  });

  it('resolves expiry from the configured default validity', () => {
    const before = Date.now();
    const expiry = resolveExpiry(undefined, 10);
    expect(expiry).not.toBeNull();
    expect(expiry!.getTime()).toBeGreaterThanOrEqual(before + 10 * 24 * 60 * 60 * 1000);
    expect(resolveExpiry('not-a-date', 10)).toBeNull();
    expect(resolveExpiry(new Date(Date.now() - 1000).toISOString(), 10)).toBeNull();
  });
});
