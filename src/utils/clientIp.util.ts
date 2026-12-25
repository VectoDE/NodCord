import type { Request } from 'express';

/**
 * Client IP for rate limits and logs.
 *
 * Uses req.ip exclusively. Express evaluates X-Forwarded-For only as far
 * as `trust proxy` (TRUST_PROXY_HOPS) allows. This function never reads
 * the header itself: its leftmost entry is freely settable by the client.
 */
export function resolveClientIp(req: Pick<Request, 'ip' | 'socket'>): string | undefined {
  return req.ip || req.socket?.remoteAddress || undefined;
}
