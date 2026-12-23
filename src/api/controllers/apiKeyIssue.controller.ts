import type { Request, Response } from 'express';

import { createApiKeyMaterial } from '@/services/apiKey.service';
import prisma from '@/services/prisma.service';
import { safeAsync } from '@/utils/async.util';
import { standardResponse } from '@/utils/response.util';

const DEFAULT_VALIDITY_DAYS = 90;
const MAX_NAME_LENGTH = 100;

/** Accepts an ISO date in the future, otherwise the default validity. */
function resolveExpiry(raw: unknown): Date {
  if (typeof raw === 'string') {
    const date = new Date(raw);
    if (!Number.isNaN(date.getTime()) && date.getTime() > Date.now()) return date;
  }
  return new Date(Date.now() + DEFAULT_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
}

/**
 * Creates an API key and returns it exactly once. The database only keeps
 * the sha256 hash, so the plaintext cannot be shown again.
 */
export const issueApiKey = safeAsync(async (req: Request, res: Response) => {
  const user = req.user as { id?: string; tenantId?: string | null } | undefined;
  if (!user?.id) {
    standardResponse(res, 401, { error: 'Unauthorized' }, 'Unauthorized');
    return;
  }

  const body = (req.body ?? {}) as { name?: unknown; expiresAt?: unknown };
  const name =
    typeof body.name === 'string' && body.name.trim().length > 0
      ? body.name.trim().slice(0, MAX_NAME_LENGTH)
      : `API key ${new Date().toISOString().slice(0, 10)}`;
  const expiresAt = resolveExpiry(body.expiresAt);

  const { id, key, keyHash } = createApiKeyMaterial();
  await prisma.apiKey.create({
    data: {
      id,
      userId: user.id,
      name,
      key: keyHash,
      expiresAt,
      tenantId: user.tenantId ?? null,
      metadata: {},
    },
  });

  standardResponse(
    res,
    201,
    { id, name, expiresAt, key },
    'API key created. It is shown only once, store it now.',
  );
});
