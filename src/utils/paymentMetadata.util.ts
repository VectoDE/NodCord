import type { AuthUser } from '@/middlewares/authentication.middleware';

/**
 * Metadata for Stripe checkout sessions.
 *
 * The webhook (stripe.service.ts) assigns payments via `userId` and
 * `tenantId`, so only the server sets these keys.
 */

export type MetadataIntent = 'one_time' | 'subscription';

/** Stripe allows metadata keys up to 40 characters, at most 50 entries. */
const METADATA_KEY_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
const METADATA_MAX_ENTRIES = 50;
const FORBIDDEN_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);
/** Only the server sets these keys. */
const RESERVED_METADATA_KEYS: ReadonlySet<string> = new Set([
  'intent',
  'userId',
  'userEmail',
  'tenantId',
]);

/**
 * Accepts only keys from a fixed character set, which excludes
 * `__proto__`, `constructor` and similar names (remote property
 * injection); entries are collected in a Map.
 */
export function normalizeMetadata(input: unknown): Record<string, string> | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const entries = Object.entries(input as Record<string, unknown>);
  if (!entries.length) return undefined;

  const result = new Map<string, string>();
  for (const [key, value] of entries) {
    if (result.size >= METADATA_MAX_ENTRIES) break;
    if (!METADATA_KEY_PATTERN.test(key) || FORBIDDEN_KEYS.has(key)) continue;
    if (typeof value === 'string') {
      result.set(key, value);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      result.set(key, String(value));
    }
  }
  return result.size ? Object.fromEntries(result) : undefined;
}

export function buildMetadata(
  user: AuthUser | undefined,
  provided: Record<string, string> | undefined,
  intent: MetadataIntent,
): Record<string, string> {
  // Client-supplied values first, server values after: the client can
  // neither set nor overwrite reserved keys (userId, userEmail, tenantId,
  // intent). The webhook assigns payments via userId.
  const metadata = new Map<string, string>();
  for (const [key, value] of Object.entries(provided ?? {})) {
    if (!RESERVED_METADATA_KEYS.has(key)) metadata.set(key, value);
  }
  metadata.set('intent', intent);
  if (user?.id) metadata.set('userId', user.id);
  if (user?.email) metadata.set('userEmail', user.email);
  // tenantId nur serverseitig aus dem angemeldeten Nutzer (#111), nie vom Client.
  const tenantId = (user as { tenantId?: unknown } | undefined)?.tenantId;
  if (typeof tenantId === 'string' && tenantId.length > 0) metadata.set('tenantId', tenantId);

  return Object.fromEntries(metadata);
}
