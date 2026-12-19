/**
 * Start-Prüfung aller Secrets (#116).
 *
 * Außerhalb von development/test (fail-closed, auch wenn NODE_ENV fehlt)
 * müssen SESSION_SECRET, JWT_SECRET, CSRF_SECRET und ACCESS_TOKEN_SECRET
 * gesetzt, mindestens 32 Zeichen lang und keine Platzhalter sein.
 * Werte werden nie geloggt oder in Fehlermeldungen aufgenommen.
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

/** Namen der fehlenden/zu schwachen Secrets (ohne Werte). */
export function findWeakSecrets(env: NodeJS.ProcessEnv = process.env): RequiredSecret[] {
  return REQUIRED_SECRETS.filter((name) => {
    const value = env[name]?.trim() ?? '';
    return value.length < MIN_SECRET_LENGTH || PLACEHOLDERS.has(value.toLowerCase());
  });
}

/**
 * Wirft außerhalb von development/test, wenn ein erforderliches Secret
 * fehlt oder zu schwach ist. In development/test nur Warnliste zurückgeben.
 */
export function validateStartupSecrets(
  env: NodeJS.ProcessEnv = process.env,
): RequiredSecret[] {
  const weak = findWeakSecrets(env);
  if (weak.length > 0 && !isDevelopmentOrTest(env)) {
    throw new Error(
      `[SECURITY] Fehlende oder zu schwache Secrets (mindestens ${MIN_SECRET_LENGTH} Zeichen, ` +
        `keine Platzhalter): ${weak.join(', ')}. Start abgebrochen.`,
    );
  }
  return weak;
}
