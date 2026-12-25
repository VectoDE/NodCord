import type { IRouter, RequestHandler } from 'express';

import { corsMiddleware } from '@/middlewares/cors.middleware';
import { globalApiLimiter } from '@/middlewares/httpRateLimit.middleware';
import { rateLimiterMiddleware } from '@/middlewares/rateLimiter.middleware';
import { normalizeOrigin } from '@/utils/origin.util';

export interface CorsAndRateLimitOptions {
  /** Allowed origins for CORS. */
  corsOrigins: readonly string[];
  /** Token-bucket limiter namespace (default: global). */
  rateLimiterNamespace?: string;
}

/**
 * Order (#110, #91):
 * 1. For an allowed origin, `Access-Control-Allow-Origin` is set before
 *    the limiters (the value comes from the allowlist, never from the
 *    request), so even a 429 response carries the header and the browser
 *    shows the real status instead of a CORS error.
 * 2. The rate limiters run before the actual CORS check, so rejected
 *    origins and preflights are counted too and cannot bypass the
 *    limiters without limit.
 * 3. The CORS middleware then decides on rejection (403 without ACAO
 *    for foreign origins) and preflight responses.
 */
export function applyCorsAndRateLimits(target: IRouter, options: CorsAndRateLimitOptions): void {
  const presetAllowOrigin: RequestHandler = (req, res, next) => {
    // The header value is the configured allowlist entry itself, never a
    // value derived from the request.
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
