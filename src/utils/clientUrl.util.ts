import { normalizeOrigin } from '@/utils/origin.util';

/**
 * Public address for the startup log. If CLIENT_BASE_URL is a full URL
 * (for example http://localhost:4000) it is used unchanged; otherwise it
 * is composed from CLIENT_HTTPS (true/https), host and port.
 */
export function resolveClientPublicUrl(
  port: number,
  env: Record<string, string | undefined> = process.env,
): string {
  const rawBase = env['CLIENT_BASE_URL']?.trim() ?? '';
  const origin = /^https?:\/\//i.test(rawBase) ? normalizeOrigin(rawBase) : null;
  if (origin) return origin;

  const httpsFlag = env['CLIENT_HTTPS']?.trim().toLowerCase();
  const protocol = httpsFlag === 'true' || httpsFlag === 'https' ? 'https' : 'http';
  // Hostname only: userinfo, path and a supplied port are dropped.
  const host =
    rawBase
      .replace(/^.*@/, '')
      .replace(/[/?#].*$/, '')
      .replace(/:\d+$/, '') || 'localhost';
  return `${protocol}://${host}:${port}`;
}
