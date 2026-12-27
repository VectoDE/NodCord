jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  prisma: { betaKey: { create: jest.fn() }, betaSystem: { findFirst: jest.fn() } },
  default: { betaKey: { create: jest.fn() }, betaSystem: { findFirst: jest.fn() } },
}));

import { generateBetaKey } from '@/api/controllers/beta.controller';

describe('generateBetaKey', () => {
  it('returns a BETA- prefix plus 32 uppercase hex characters (128 bits)', () => {
    expect(generateBetaKey()).toMatch(/^BETA-[0-9A-F]{32}$/);
  });

  it('does not repeat keys across many generations', () => {
    const keys = new Set(Array.from({ length: 500 }, () => generateBetaKey()));
    expect(keys.size).toBe(500);
  });
});
