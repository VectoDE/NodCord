/**
 * Startup validation of all secrets (#116).
 *
 * Outside development/test (fail-closed, also when NODE_ENV is missing),
 * SESSION_SECRET, JWT_SECRET, CSRF_SECRET and ACCESS_TOKEN_SECRET must
 * be set, at least 32 characters long and not placeholders. Values are
 * never logged or included in error messages.
 */

export const REQUIRED_SECRETS = [
  'SESSION_SECRET',
  'JWT_SECRET',
  'CSRF_SECRET',
  'ACCESS_TOKEN_SECRET',
] as const;

export type RequiredSecret = (typeof REQUIRED_SECRETS)[number];

const MIN_SECRET_LENGTH = 32;
const PLACEHOLDERS = new Set([
  'secret',
  'change_me',
  'changeme',
  'session_secret',
  'jwt_secret',
  'csrf_secret',
  'access_token_secret',
  'replace-me',
  'your-secret',
]);

export function isDevelopmentOrTest(env: NodeJS.ProcessEnv = process.env): boolean {
  return env['NODE_ENV'] === 'development' || env['NODE_ENV'] === 'test';
}

/** Names of the missing/too-weak secrets (without values). */
export function findWeakSecrets(env: NodeJS.ProcessEnv = process.env): RequiredSecret[] {
  return REQUIRED_SECRETS.filter((name) => {
    const value = env[name]?.trim() ?? '';
    return value.length < MIN_SECRET_LENGTH || PLACEHOLDERS.has(value.toLowerCase());
  });
}

/**
 * Throws outside development/test when a required secret is missing or
 * too weak. In development/test, only returns the warning list.
 */
export function validateStartupSecrets(env: NodeJS.ProcessEnv = process.env): RequiredSecret[] {
  const weak = findWeakSecrets(env);
  if (weak.length > 0 && !isDevelopmentOrTest(env)) {
    throw new Error(
      `[SECURITY] Missing or too weak secrets (at least ${MIN_SECRET_LENGTH} characters, ` +
        `no placeholders): ${weak.join(', ')}. Startup aborted.`,
    );
  }
  return weak;
}
