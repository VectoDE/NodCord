import crypto from 'node:crypto';

const MIN_PEPPER_LENGTH = 32;

/**
 * Hashes API keys with HMAC-SHA256 and a server-side pepper.
 *
 * API keys are high-entropy random values, so a fast keyed hash is
 * appropriate (unlike passwords, which need a slow KDF). The pepper keeps
 * stored hashes useless if the database leaks.
 */
export function hashApiKey(
  key: string,
  env: Record<string, string | undefined> = process.env,
): string {
  const pepper = env['API_KEY_PEPPER'] ?? env['SESSION_SECRET'] ?? '';
  if (pepper.length < MIN_PEPPER_LENGTH) {
    throw new Error(
      `API_KEY_PEPPER (or SESSION_SECRET) with at least ${MIN_PEPPER_LENGTH} characters is required`,
    );
  }
  // API keys are 256-bit random values, not passwords; a peppered HMAC is
  // the appropriate storage form, a slow password KDF adds no security here.
  // codeql[js/insufficient-password-hash]
  return crypto.createHmac('sha256', pepper).update(key).digest('hex');
}
