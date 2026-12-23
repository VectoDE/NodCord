import crypto from 'node:crypto';

import type { ApiKeyRecord, ApiKeyStore } from '@/middlewares/apiKeyMiddleware';
import prisma from '@/services/prisma.service';

/** API keys are stored as sha256 hashes; the plaintext exists only once. */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

/**
 * Key format: `<id>.<secret>`. The id is the ApiKey row id, so the
 * middleware can look up the record without scanning the table.
 */
export function createApiKeyMaterial(id: string = crypto.randomUUID()): {
  id: string;
  key: string;
  keyHash: string;
} {
  const secret = crypto.randomBytes(32).toString('base64url');
  const key = `${id}.${secret}`;
  return { id, key, keyHash: hashApiKey(key) };
}

/** Prisma-backed store for `requireApiKey` (DB keys, not just the env key). */
export const prismaApiKeyStore: ApiKeyStore = {
  async findById(keyId: string): Promise<ApiKeyRecord | null> {
    const row = await prisma.apiKey.findUnique({
      where: { id: keyId },
      select: { id: true, key: true, name: true, expiresAt: true },
    });
    if (!row) return null;
    return {
      keyId: row.id,
      keyHash: row.key,
      active: row.expiresAt.getTime() > Date.now(),
      meta: { name: row.name },
    };
  },
};
