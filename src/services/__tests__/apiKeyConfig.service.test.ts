jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  prisma: { systemSetting: { findMany: jest.fn() } },
  default: { systemSetting: { findMany: jest.fn() } },
}));

import prisma from '@/services/prisma.service';
import { resolveApiKeyIssueConfig } from '@/services/apiKeyConfig.service';

const findMany = prisma.systemSetting.findMany as unknown as jest.Mock;

describe('apiKeyConfig.service', () => {
  beforeEach(() => {
    findMany.mockReset();
  });

  it('uses code defaults without a tenant', async () => {
    await expect(resolveApiKeyIssueConfig(null)).resolves.toEqual({
      defaultValidityDays: 90,
      maxNameLength: 100,
    });
    expect(findMany).not.toHaveBeenCalled();
  });

  it('reads issuance limits from the database at runtime', async () => {
    findMany.mockResolvedValueOnce([
      { key: 'apiKey.defaultValidityDays', value: 30 },
      { key: 'apiKey.maxNameLength', value: 50 },
    ]);
    await expect(resolveApiKeyIssueConfig('tenant-1')).resolves.toEqual({
      defaultValidityDays: 30,
      maxNameLength: 50,
    });
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ tenantId: 'tenant-1' }),
      }),
    );
  });

  it('falls back on missing or invalid database values', async () => {
    findMany.mockResolvedValueOnce([
      { key: 'apiKey.defaultValidityDays', value: 0 },
      { key: 'apiKey.maxNameLength', value: 'long' },
    ]);
    await expect(resolveApiKeyIssueConfig('tenant-1')).resolves.toEqual({
      defaultValidityDays: 90,
      maxNameLength: 100,
    });
  });
});
