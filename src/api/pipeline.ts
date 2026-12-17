import type { IRouter, RequestHandler } from 'express';

import { corsMiddleware } from '@/middlewares/cors.middleware';
import { globalApiLimiter } from '@/middlewares/httpRateLimit.middleware';
import { rateLimiterMiddleware } from '@/middlewares/rateLimiter.middleware';
import { normalizeOrigin } from '@/utils/origin.util';

export interface CorsAndRateLimitOptions {
  /** Erlaubte Origins für CORS. */
  corsOrigins: readonly string[];
  /** Namespace des Token-Bucket-Limiters (Standard: global). */
  rateLimiterNamespace?: string;
}

/**
 * Reihenfolge (#110, #91):
 * 1. Für einen erlaubten Origin wird `Access-Control-Allow-Origin` schon
 *    vor den Limitern gesetzt (Wert stammt aus der Allowlist, nie aus dem
 *    Request), damit auch eine 429-Antwort den Header trägt und der
 *    Browser den echten Status statt eines CORS-Fehlers zeigt.
 * 2. Die Rate-Limiter laufen vor der eigentlichen CORS-Prüfung, damit
 *    auch abgelehnte Origins und Preflights gezählt werden und nicht
 *    unbegrenzt an den Limitern vorbei laufen.
 * 3. Die CORS-Middleware entscheidet danach über Ablehnung (403 ohne
 *    ACAO für fremde Origins) und Preflight-Antworten.
 */
export function applyCorsAndRateLimits(target: IRouter, options: CorsAndRateLimitOptions): void {
  const presetAllowOrigin: RequestHandler = (req, res, next) => {
    // Header-Wert ist der konfigurierte Allowlist-Eintrag selbst, nie ein
    // aus dem Request abgeleiteter Wert.
    const requested = normalizeOrigin(req.headers.origin);
    const configured = requested
      ? options.corsOrigins.find((entry) => normalizeOrigin(entry) === requested)
      : undefined;
    if (configured) {
      res.setHeader('Access-Control-Allow-Origin', configured);
      res.setHeader('Vary', 'Origin');
    }
    next();
  };

  target.use(presetAllowOrigin);
  target.use(globalApiLimiter);
  target.use(
    rateLimiterMiddleware({
      tokensPerSecond: 10,
      burst: 30,
      namespace: options.rateLimiterNamespace ?? 'global',
    }),
  );
  target.use(corsMiddleware({ origin: options.corsOrigins }));
}
