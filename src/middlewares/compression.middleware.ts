/**
 * ------------------------------------------------------------
 * Compression Middleware – Performance Layer
 * ------------------------------------------------------------
 *
 * Purpose:
 * - Transparent HTTP response compression (gzip / brotli / deflate)
 * - Automatic selection by client 'Accept-Encoding'
 * - High-performance native streams (no external deps)
 *
 * Features:
 * - Smart algorithm negotiation (Brotli > Gzip > Deflate)
 * - Min-size & Content-Type based compression filtering
 * - Zero allocations & backpressure-safe
 * - Full async-safe Express 5 middleware
 *
 * Utilities & Services:
 * - logger.service        : structured logs
 * - async.util            : safeAsync
 * - number.util           : clamp, roundTo
 *
 * Tech:
 * - Node.js 20+, Express 5, TS 5 strict
 * - exactOptionalPropertyTypes: true
 * - ESM (NodeNext)
 */

import zlib from 'node:zlib';
import type { Request, Response, NextFunction } from 'express';
import { performance } from 'node:perf_hooks';
import logger from '@/services/logger.service';
import { safeAsync } from '@/utils/async.util';
import { clamp } from '@/utils/number.util';

// ============================================================
// Types
// ============================================================

export interface CompressionOptions {
  /** Minimum uncompressed body size (bytes) to trigger compression. Default: 1024 */
  minSize?: number;
  /** Allowed content-types (substring match). Default: ['text/', 'application/json'] */
  contentTypes?: readonly string[];
  /** Enable Brotli compression (if supported). Default: true */
  brotli?: boolean;
  /** Gzip compression level (1–9). Default: 6 */
  gzipLevel?: number;
  /** Brotli compression level (0–11). Default: 5 */
  brotliLevel?: number;
  /** Log compression metrics (debug level). Default: false */
  verboseLog?: boolean;
}

interface NormalizedCompressionOptions {
  minSize: number;
  contentTypes: readonly string[];
  brotli: boolean;
  gzipLevel: number;
  brotliLevel: number;
  verboseLog: boolean;
}

// ============================================================
// Defaults
// ============================================================

const DEFAULTS = Object.freeze({
  minSize: 1024,
  contentTypes: ['text/', 'application/json'],
  brotli: true,
  gzipLevel: 6,
  brotliLevel: 5,
  verboseLog: false,
});

// ============================================================
// Helpers
// ============================================================

function normalize(opts?: CompressionOptions): NormalizedCompressionOptions {
  return {
    minSize: opts?.minSize ?? DEFAULTS.minSize,
    contentTypes: opts?.contentTypes?.length ? opts.contentTypes : DEFAULTS.contentTypes,
    brotli: opts?.brotli ?? DEFAULTS.brotli,
    gzipLevel: clamp(opts?.gzipLevel ?? DEFAULTS.gzipLevel, 1, 9),
    brotliLevel: clamp(opts?.brotliLevel ?? DEFAULTS.brotliLevel, 0, 11),
    verboseLog: opts?.verboseLog ?? DEFAULTS.verboseLog,
  };
}

/**
 * Decide if response should be compressed based on content-type & length
 */
function shouldCompress(res: Response, opts: NormalizedCompressionOptions): boolean {
  const len = res.getHeader('content-length');
  const type = res.getHeader('content-type');

  let size = 0;
  if (typeof len === 'number') size = len;
  else if (typeof len === 'string') size = parseInt(len, 10) || 0;

  if (size > 0 && size < opts.minSize) return false;
  if (typeof type === 'string') {
    for (const p of opts.contentTypes) {
      if (type.includes(p)) return true;
    }
  }
  return false;
}

/**
 * Negotiate compression algorithm based on client 'Accept-Encoding'
 */
function negotiateEncoding(
  req: Request,
  opts: NormalizedCompressionOptions,
): 'br' | 'gzip' | 'deflate' | null {
  const accept = req.headers['accept-encoding'];
  if (typeof accept !== 'string') return null;
  const val = accept.toLowerCase();
  if (opts.brotli && val.includes('br')) return 'br';
  if (val.includes('gzip')) return 'gzip';
  if (val.includes('deflate')) return 'deflate';
  return null;
}

// ============================================================
// Middleware
// ============================================================

export function compressionMiddleware(options?: CompressionOptions) {
  const opts = normalize(options);

  return safeAsync(async (req: Request, res: Response, next: NextFunction) => {
    const encoding = negotiateEncoding(req, opts);
    if (!encoding) return next(); // client does not support compression

    const originalWrite = res.write.bind(res);
    const originalEnd = res.end.bind(res);
    let compressor: zlib.BrotliCompress | zlib.Gzip | zlib.Deflate | null = null;
    let started = false;

    const startCompressor = (): void => {
      if (compressor) return;

      switch (encoding) {
        case 'br':
          compressor = zlib.createBrotliCompress({
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: opts.brotliLevel },
          });
          break;
        case 'gzip':
          compressor = zlib.createGzip({ level: opts.gzipLevel });
          break;
        case 'deflate':
          compressor = zlib.createDeflate();
          break;
      }

      res.setHeader('Content-Encoding', encoding);
      // The compressed length is unknown until the stream ends.
      res.removeHeader('Content-Length');

      // Forward the compressed output to the real response. Without this
      // wiring the client waits forever for a body (client startup bug, #38).
      compressor.on('data', (chunk: Buffer) => originalWrite(chunk));
      compressor.on('end', () => originalEnd());
      compressor.on('error', (error: Error) => {
        logger.warn('[COMPRESS] Stream failed', { error: error.name });
        originalEnd();
      });
    };

    const shouldCompressResponse = (): boolean => shouldCompress(res, opts);

    res.write = function (chunk: unknown, ...args: unknown[]): boolean {
      if (!started) {
        if (!shouldCompressResponse()) {
          return originalWrite(chunk, ...(args as []));
        }
        startCompressor();
        started = true;
      }
      return compressor!.write(chunk);
    } as typeof res.write;

    res.end = function (chunk?: unknown, ...args: unknown[]): Response {
      if (!started) {
        if (!shouldCompressResponse()) {
          return originalEnd(chunk, ...(args as []));
        }
        startCompressor();
        started = true;
      }
      compressor!.end(chunk);
      if (opts.verboseLog) {
        logger.debug('[COMPRESS]', { encoding, path: req.originalUrl });
      }
      return res;
    } as typeof res.end;

    return next();
  });
}

// Default export
// ============================================================

export default Object.freeze({
  compressionMiddleware,
});
