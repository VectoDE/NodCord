import type { Request, Response } from 'express';

import { createApiKeyMaterial } from '@/services/apiKey.service';
import prisma from '@/services/prisma.service';
import { safeAsync } from '@/utils/async.util';
import { standardResponse } from '@/utils/response.util';

const DEFAULT_VALIDITY_DAYS = 90;
const MAX_NAME_LENGTH = 100;

/** Accepts an ISO date in the future, otherwise the default validity. */
function resolveExpiry(raw: unknown): Date | null {
  if (raw === undefined) {
    return new Date(Date.now() + DEFAULT_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
  }
  if (typeof raw === 'string') {
    const date = new Date(raw);
    if (!Number.isNaN(date.getTime()) && date.getTime() > Date.now()) return date;
  }
  return null;
}

/**
 * Creates an API key and returns it exactly once. The database only keeps
 * a scrypt hash of a peppered HMAC-SHA256, so the plaintext cannot be shown again.
 */
export const issueApiKey = safeAsync(async (req: Request, res: Response) => {
  const user = req.user as { id?: string; tenantId?: string | null } | undefined;
  if (!user?.id) {
    standardResponse(res, 401, { error: 'Unauthorized' }, 'Unauthorized');
    return;
  }

  const body = (req.body ?? {}) as { name?: unknown; expiresAt?: unknown };
  if (
    body.name !== undefined &&
    (typeof body.name !== 'string' || body.name.trim().length > MAX_NAME_LENGTH)
  ) {
    standardResponse(res, 400, { error: 'Invalid name' }, 'Invalid name');
    return;
  }
  const expiresAt = resolveExpiry(body.expiresAt);
  if (!expiresAt) {
    standardResponse(res, 400, { error: 'Invalid expiresAt' }, 'Invalid expiresAt');
    return;
  }

  const { id, key, keyHash } = createApiKeyMaterial();
  // The schema enforces @@unique([userId, name]), so the default name must
  // differ per issuance, not only per day.
  const name =
    typeof body.name === 'string' && body.name.trim().length > 0
      ? body.name.trim()
      : `API key ${new Date().toISOString().slice(0, 10)} ${id.slice(0, 8)}`;
  try {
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
  } catch (err) {
    if ((err as { code?: string }).code === 'P2002') {
      standardResponse(res, 409, { error: 'Name already in use' }, 'Name already in use');
      return;
    }
    throw err;
  }

  standardResponse(
    res,
    201,
    { id, name, expiresAt, key },
    'API key created. It is shown only once, store it now.',
  );
});
