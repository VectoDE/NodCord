import crypto from 'node:crypto';

const MIN_PEPPER_LENGTH = 32;

/**
 * Hashes API keys for storage: scrypt over a peppered HMAC-SHA256 of the
 * full key, salted with the key id (the `<id>` prefix of `<id>.<secret>`).
 * API keys are 256-bit random values, so this is defense in depth: the
 * pepper keeps stored hashes useless if the database leaks, and scrypt
 * keeps them expensive to attack even if the pepper leaks as well.
 * Hashing only happens after a database record for the id was found, so
 * unknown ids cannot be used to force scrypt work.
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
  const peppered = crypto.createHmac('sha256', pepper).update(key).digest();
  const salt = key.split('.')[0] || 'nodcord-api-key';
  return crypto.scryptSync(peppered, salt, 32, { N: 16384, r: 8, p: 1 }).toString('hex');
}
