jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  prisma: { apiKey: { findUnique: jest.fn() } },
  default: { apiKey: { findUnique: jest.fn() } },
}));

import crypto from 'node:crypto';

import prisma from '@/services/prisma.service';
import { createApiKeyMaterial, hashApiKey, prismaApiKeyStore } from '@/services/apiKey.service';

const findUnique = prisma.apiKey.findUnique as unknown as jest.Mock;

const PEPPER = 'p'.repeat(32);

describe('apiKey.service', () => {
  beforeEach(() => {
    process.env['API_KEY_PEPPER'] = PEPPER;
  });

  afterEach(() => {
    delete process.env['API_KEY_PEPPER'];
  });

  it('hashes keys with scrypt over a peppered HMAC-SHA256', () => {
    const peppered = crypto.createHmac('sha256', PEPPER).update('key-1.secret').digest();
    const expected = crypto
      .scryptSync(peppered, 'key-1', 32, { N: 16384, r: 8, p: 1 })
      .toString('hex');
    expect(hashApiKey('key-1.secret')).toBe(expected);
    expect(hashApiKey('key-1.other')).not.toBe(expected);
  });

  it('refuses to hash without a pepper', () => {
    delete process.env['API_KEY_PEPPER'];
    const previous = process.env['SESSION_SECRET'];
    delete process.env['SESSION_SECRET'];
    expect(() => hashApiKey('abc')).toThrow(/API_KEY_PEPPER/);
    if (previous !== undefined) process.env['SESSION_SECRET'] = previous;
  });

  it('creates an id-prefixed key whose hash is stored', () => {
    const { id, key, keyHash } = createApiKeyMaterial();
    expect(key.startsWith(`${id}.`)).toBe(true);
    expect(keyHash).toBe(hashApiKey(key));

    const second = createApiKeyMaterial(id);
    expect(second.key).not.toBe(key);
  });

  it('maps an active database row', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'key-1',
      key: 'hash-1',
      name: 'Deploy',
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(prismaApiKeyStore.findById('key-1')).resolves.toEqual({
      keyId: 'key-1',
      keyHash: 'hash-1',
      active: true,
      meta: { name: 'Deploy' },
    });
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'key-1' },
      select: { id: true, key: true, name: true, expiresAt: true },
    });
  });

  it('marks an expired row inactive and returns null for unknown ids', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'key-2',
      key: 'hash-2',
      name: 'Old',
      expiresAt: new Date(Date.now() - 60_000),
    });
    await expect(prismaApiKeyStore.findById('key-2')).resolves.toMatchObject({ active: false });

    findUnique.mockResolvedValueOnce(null);
    await expect(prismaApiKeyStore.findById('missing')).resolves.toBeNull();
  });
});
