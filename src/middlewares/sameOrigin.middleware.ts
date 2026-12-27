/**
 * ------------------------------------------------------------
 * Same-Origin CSRF Guard
 * ------------------------------------------------------------
 *
 * Protection against cross-site request forgery for the EJS frontend
 * (client), which works with cookies (session and JWT cookie).
 *
 * Method (OWASP "Verifying Origin With Standard Headers"):
 * - Safe methods (GET/HEAD/OPTIONS) pass through.
 * - State-changing methods (POST/PUT/PATCH/DELETE and others) must carry
 *   an `Origin` header (or `Referer` as a substitute) matching the own
 *   origin or an entry of the explicit allowlist.
 * - If both headers are missing or the origin is "null", the request is
 *   rejected with 403 (fail-closed). Modern browsers send `Origin` on
 *   every non-GET request.
 *
 * `SameSite=Lax` on the session cookie complements this protection.
 */

import type { Request, Response, NextFunction } from 'express';
import logger from '@/services/logger.service';
import { normalizeOrigin, requestSourceOrigin } from '@/utils/origin.util';
import { parseAcceptLanguage, resolveLocale, translate } from '@/i18n';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Localised CSRF error text for the request language (English fallback). */
function csrfErrorText(req: Request): string {
  const locale = resolveLocale(parseAcceptLanguage(req.get('accept-language')));
  return translate(locale, 'client.error.csrfOrigin');
}

export interface SameOriginGuardOptions {
  /** Additionally trusted origins (for example a public URL behind a proxy). */
  trustedOrigins?: readonly string[];
  /** Exempt paths (for example webhooks with their own signature check). */
  exclude?: readonly (string | RegExp)[];
}

function isExcluded(path: string, rules: readonly (string | RegExp)[]): boolean {
  for (const rule of rules) {
    if (typeof rule === 'string' ? rule === path : rule.test(path)) return true;
  }
  return false;
}

/**
 * Express middleware: rejects state-changing requests from a foreign
 * source with 403. The user-facing error text comes from the message
 * catalogs (#171), resolved from the request language.
 */
export function sameOriginGuard(options: SameOriginGuardOptions = {}) {
  const trusted = new Set(
    (options.trustedOrigins ?? [])
      .map((o) => normalizeOrigin(o))
      .filter((o): o is string => o !== null),
  );
  const exclude = options.exclude ?? [];

  return function sameOriginCsrfGuard(req: Request, res: Response, next: NextFunction): void {
    if (SAFE_METHODS.has(req.method)) return next();
    if (exclude.length && isExcluded(req.path, exclude)) return next();

    // Double-submit check as a second layer: when a CSRF token cookie and
    // a token header are both present they must match. The names are read
    // literally so the comparison is statically recognisable. Requests
    // without a token pair are decided by the origin check below.
    const cookieTok = req.cookies?.['csrf_token'] as string | undefined;
    const headerTok = req.headers['x-csrf-token'] as string | undefined;
    if (cookieTok && headerTok && cookieTok !== headerTok) {
      logger.warn('[CSRF] Token mismatch (cookie vs header).', {
        method: req.method,
        path: req.path,
      });
      const accept = req.get('accept') ?? '';
      if (req.xhr || accept.includes('application/json')) {
        res.status(403).json({ error: csrfErrorText(req) });
        return;
      }
      res.status(403).type('text/plain').send(csrfErrorText(req));
      return;
    }

    const source = requestSourceOrigin(
      req.get('origin') ?? undefined,
      req.get('referer') ?? undefined,
    );
    const host = req.get('host');
    const self = host ? normalizeOrigin(`${req.protocol}://${host}`) : null;

    if (source && (source === self || trusted.has(source))) return next();

    logger.warn('[CSRF] Cross-origin request rejected', {
      method: req.method,
      path: req.path,
      origin: req.get('origin') ?? null,
      hasReferer: Boolean(req.get('referer')),
    });

    const accept = req.get('accept') ?? '';
    if (req.xhr || accept.includes('application/json')) {
      res.status(403).json({ error: csrfErrorText(req) });
      return;
    }
    res.status(403).type('text/plain').send(csrfErrorText(req));
  };
}

export default Object.freeze({ sameOriginGuard });
