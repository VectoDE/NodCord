/**
 * ------------------------------------------------------------
 * Origin Utilities
 * ------------------------------------------------------------
 *
 * Pure helper functions (no Express/logger dependency) for CORS
 * allowlists and the origin/referer check of the CSRF protection.
 */

/**
 * Normalises an origin string to lowercase `scheme://host[:port]`.
 * Returns `null` when the value is not a valid http(s) origin
 * (including the literal origin "null").
 */
export function normalizeOrigin(value: string | undefined | null): string | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === 'null') return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Reads a comma-separated origin list (for example from an environment
 * variable) and returns only valid, normalised origins. `*` is
 * deliberately discarded.
 */
export function parseOriginList(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const out = new Set<string>();
  for (const part of raw.split(',')) {
    const origin = normalizeOrigin(part);
    if (origin) out.add(origin);
  }
  return [...out];
}

/**
 * Looks up the request origin in an allowlist and returns the entry
 * **from the allowlist** (never the request value itself).
 */
export function findAllowedOrigin(
  originHeader: string | undefined,
  allowList: readonly string[],
): string | undefined {
  const requested = normalizeOrigin(originHeader);
  if (!requested) return undefined;
  const match = allowList.find((entry) => normalizeOrigin(entry) === requested);
  return match ? (normalizeOrigin(match) ?? undefined) : undefined;
}

/**
 * Determines the request origin from the `Origin` header or, if that is
 * missing, from the `Referer` header. Returns `null` when both are
 * missing or invalid.
 */
export function requestSourceOrigin(
  originHeader: string | undefined,
  refererHeader: string | undefined,
): string | null {
  if (originHeader !== undefined) return normalizeOrigin(originHeader);
  return normalizeOrigin(refererHeader);
}

/**
 * Decides whether a state-changing request is allowed by its source
 * (OWASP "Verifying Origin With Standard Headers").
 *
 * - Origin or referer present: allowed only when the normalised value is
 *   in `allowed`. The literal origin "null" and invalid values are never allowed.
 * - Both headers missing: allowed only without a cookie (server-to-server,
 *   bearer/API key). A browser with a cookie always sends Origin on non-GET.
 * - Empty allowlist: never allowed when a source is given (fail-closed).
 */
export function isAllowedMutationSource(input: {
  origin: string | undefined;
  referer: string | undefined;
  hasCookie: boolean;
  allowed: ReadonlySet<string>;
}): boolean {
  const { origin, referer, hasCookie, allowed } = input;
  if (origin === undefined && referer === undefined) return !hasCookie;
  const source = requestSourceOrigin(origin, referer);
  if (!source) return false;
  return allowed.has(source);
}
