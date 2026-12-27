/**
 * ------------------------------------------------------------
 * JWT Utility – Security & Performance
 * ------------------------------------------------------------
 *
 * Features:
 * - HS256 & RS256 algorithm support
 * - In-memory key caching (env or file-based)
 * - Access & Refresh token signing, verifying, rotating
 * - Secure cookie helpers
 * - Full TypeScript 5.x & jsonwebtoken@9.x compatibility
 */

import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import type { JwtPayload, SignOptions, VerifyOptions, Secret, PrivateKey } from 'jsonwebtoken';
import type { StringValue } from 'ms';
import { settingNumber, settingString, settingValue } from '@/bot/services/botConfig.service';
import logger from '@/services/logger.service';

// ============================================================
// Type Definitions
// ============================================================

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  role?: string;
  scopes?: string[];
  [key: string]: unknown;
}

export interface RefreshTokenPayload extends JwtPayload {
  sub: string;
  tokenType: 'refresh';
  [key: string]: unknown;
}

export interface CookieOptions {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'strict' | 'lax' | 'none';
    domain?: string | undefined;
    path: string;
    maxAge?: number | undefined;
  };
}

// ============================================================
// Config
// ============================================================

const NODE_ENV = process.env['NODE_ENV'] ?? 'development';
const IS_PROD = NODE_ENV === 'production';

export type JwtAlgorithm = 'HS256' | 'RS256';

/**
 * Signing algorithm from the database `jwtAlgorithm` bot setting, read at
 * call time (#204 key-rotation review). Only `HS256` and `RS256` are
 * accepted; any other value fails closed instead of silently falling
 * back, so a mistyped or tampered row can never downgrade verification
 * to an unexpected algorithm. Verification always allows exactly the
 * configured algorithm with its matching key (HS256: `JWT_SECRET`,
 * RS256: the RSA public key), which rules out algorithm confusion
 * between the HMAC secret and the RSA public key. Switching the
 * algorithm invalidates previously issued tokens; provision the
 * matching key/secret in the environment before switching. Signing
 * keys and secrets themselves stay in the environment.
 */
export function resolveJwtAlgorithm(): JwtAlgorithm {
  const configured = settingString('jwtAlgorithm', 'HS256').toUpperCase();
  if (configured === 'HS256' || configured === 'RS256') return configured;
  const msg = `[JWT] Unsupported jwtAlgorithm bot setting: ${configured}`;
  logger.error(msg);
  throw new Error(msg);
}

/**
 * JWT claims and lifetimes are database bot settings (#204), read at call
 * time. Changing issuer/audience invalidates previously issued tokens;
 * signing keys/secrets stay in the environment.
 */
export interface JwtConfig {
  issuer: string;
  audience: string;
  accessExpires: StringValue | number;
  refreshExpires: StringValue | number;
  clockToleranceSec: number;
}

export function resolveJwtConfig(): JwtConfig {
  return {
    issuer: settingString('jwtIssuer'),
    audience: settingString('jwtAudience'),
    accessExpires: settingString('jwtAccessExpires') as StringValue,
    refreshExpires: settingString('jwtRefreshExpires') as StringValue,
    clockToleranceSec: settingNumber('jwtClockToleranceSec', 5),
  };
}

/**
 * Token cookie flags are database bot settings (`cookieDomain`,
 * `cookieSecure`), read at call time so changes apply without a
 * redeploy. `cookieSecure` is tri-state: an explicit boolean (or the
 * strings 'true'/'false') wins, anything else (including the seeded
 * `null`) keeps the previous automatic default - Secure in
 * production, off otherwise - so a missing row can never silently
 * downgrade production cookies. An empty `cookieDomain` sets no
 * Domain attribute. Operators who previously set COOKIE_DOMAIN /
 * COOKIE_SECURE copy those values into the rows once.
 */
export function resolveCookieConfig(): { domain: string | undefined; secure: boolean } {
  const domain = settingString('cookieDomain');
  const raw = settingValue('cookieSecure');
  const secure =
    typeof raw === 'boolean' ? raw : raw === 'true' ? true : raw === 'false' ? false : IS_PROD;
  return { domain: domain === '' ? undefined : domain, secure };
}

// ============================================================
// Key Management (Lazy Cached)
// ============================================================

let secretCache: Secret | null = null;
let privateKeyCache: PrivateKey | null = null;
let publicKeyCache: Secret | null = null;

function readKeyFromFile(filePath?: string): string | null {
  if (!filePath) return null;
  try {
    const abs = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath);
    return fs.readFileSync(abs, 'utf8');
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err));
    logger.error('[JWT] Failed to read key file', { filePath, error: e.message });
    return null;
  }
}

function getHS256Secret(): Secret {
  if (secretCache) return secretCache;
  const secret = process.env['JWT_SECRET'];
  if (!secret?.trim()) {
    const msg = '[JWT] Missing JWT_SECRET for HS256';
    logger.error(msg);
    throw new Error(msg);
  }
  secretCache = secret;
  return secret;
}

function getRS256PrivateKey(): PrivateKey {
  if (privateKeyCache) return privateKeyCache;
  const key =
    process.env['JWT_PRIVATE_KEY'] ?? readKeyFromFile(process.env['JWT_PRIVATE_KEY_PATH']);
  if (!key?.trim()) {
    const msg = '[JWT] Missing JWT_PRIVATE_KEY or JWT_PRIVATE_KEY_PATH for RS256';
    logger.error(msg);
    throw new Error(msg);
  }
  privateKeyCache = key;
  return key;
}

function getRS256PublicKey(): Secret {
  if (publicKeyCache) return publicKeyCache;
  const key = process.env['JWT_PUBLIC_KEY'] ?? readKeyFromFile(process.env['JWT_PUBLIC_KEY_PATH']);
  if (!key?.trim()) {
    const msg = '[JWT] Missing JWT_PUBLIC_KEY or JWT_PUBLIC_KEY_PATH for RS256';
    logger.error(msg);
    throw new Error(msg);
  }
  publicKeyCache = key;
  return key;
}

// ============================================================
// Error Classes
// ============================================================

export class TokenExpiredAuthError extends Error {
  constructor(message = 'JWT token has expired') {
    super(message);
    this.name = 'TokenExpiredAuthError';
  }
}

export class InvalidTokenAuthError extends Error {
  constructor(message = 'JWT token is invalid') {
    super(message);
    this.name = 'InvalidTokenAuthError';
  }
}

// ============================================================
// Key Resolvers
// ============================================================

function resolveSignKey(): { key: Secret | PrivateKey; algorithm: JwtAlgorithm } {
  return resolveJwtAlgorithm() === 'RS256'
    ? { key: getRS256PrivateKey(), algorithm: 'RS256' }
    : { key: getHS256Secret(), algorithm: 'HS256' };
}

function resolveVerifyKey(): { key: Secret; algorithms: JwtAlgorithm[] } {
  return resolveJwtAlgorithm() === 'RS256'
    ? { key: getRS256PublicKey(), algorithms: ['RS256'] }
    : { key: getHS256Secret(), algorithms: ['HS256'] };
}

// ============================================================
// Token Signing & Verification
// ============================================================

export function signAccessToken(
  payload: Omit<AccessTokenPayload, 'iat' | 'exp'>,
  opts?: Partial<SignOptions>,
): string {
  const { key, algorithm } = resolveSignKey();
  const config = resolveJwtConfig();

  const options: SignOptions = {
    ...(opts ?? {}),
    // Algorithm and claims come from the database settings and must not
    // be overridden by callers.
    algorithm,
    issuer: config.issuer,
    audience: config.audience,
    expiresIn: config.accessExpires,
  };

  try {
    return jwt.sign(payload, key as Secret, options);
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    logger.error('[JWT] Failed to sign access token', { error: error.message });
    throw error;
  }
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const { key, algorithms } = resolveVerifyKey();
  try {
    const config = resolveJwtConfig();
    const verified = jwt.verify(token, key, {
      algorithms,
      issuer: config.issuer,
      audience: config.audience,
      clockTolerance: config.clockToleranceSec,
    } satisfies VerifyOptions);

    if (typeof verified === 'string') throw new InvalidTokenAuthError('Unexpected payload type');
    return verified as AccessTokenPayload;
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      logger.warn('[JWT] Access token expired');
      throw new TokenExpiredAuthError();
    }
    logger.error('[JWT] Access token invalid', { error: err.message });
    throw new InvalidTokenAuthError(err.message);
  }
}

export function signRefreshToken(
  subject: string,
  extra?: Record<string, unknown>,
  opts?: Partial<SignOptions>,
): string {
  const { key, algorithm } = resolveSignKey();

  const payload = { sub: subject, tokenType: 'refresh', ...extra };
  const config = resolveJwtConfig();
  const options: SignOptions = {
    ...(opts ?? {}),
    algorithm,
    issuer: config.issuer,
    audience: config.audience,
    expiresIn: config.refreshExpires,
  };

  try {
    return jwt.sign(payload, key as Secret, options);
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    logger.error('[JWT] Failed to sign refresh token', { error: error.message });
    throw error;
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const { key, algorithms } = resolveVerifyKey();
  try {
    const config = resolveJwtConfig();
    const verified = jwt.verify(token, key, {
      algorithms,
      issuer: config.issuer,
      audience: config.audience,
      clockTolerance: config.clockToleranceSec,
    } satisfies VerifyOptions);

    if (typeof verified === 'string') throw new InvalidTokenAuthError('Unexpected payload type');
    const payload = verified as RefreshTokenPayload;
    if (payload.tokenType !== 'refresh')
      throw new InvalidTokenAuthError('Invalid refresh token type');
    return payload;
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      logger.warn('[JWT] Refresh token expired');
      throw new TokenExpiredAuthError();
    }
    logger.error('[JWT] Refresh token invalid', { error: err.message });
    throw new InvalidTokenAuthError(err.message);
  }
}

export function rotateRefreshToken(
  oldToken: string,
  extra?: Record<string, unknown>,
): { newRefreshToken: string; sub: string } {
  const payload = verifyRefreshToken(oldToken);
  const newRefreshToken = signRefreshToken(payload.sub, extra);
  return { newRefreshToken, sub: payload.sub };
}

// ============================================================
// Utility Helpers
// ============================================================

export function decodeToken(
  token: string,
): { header?: unknown; payload?: JwtPayload | string } | null {
  try {
    const decoded = jwt.decode(token, { complete: true });
    if (!decoded || typeof decoded !== 'object') return null;
    return {
      header: (decoded as any).header,
      payload: (decoded as any).payload,
    };
  } catch {
    return null;
  }
}

export function extractBearer(authHeader?: string): string | null {
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

// ============================================================
// Cookie Builders
// ============================================================

export function buildTokenCookie(
  name: string,
  value: string,
  maxAgeMs?: number,
  sameSite?: 'none' | 'lax' | 'strict',
): CookieOptions {
  const cookie = resolveCookieConfig();
  return {
    name,
    value,
    options: {
      httpOnly: true,
      secure: cookie.secure,
      sameSite: sameSite ?? (cookie.secure ? 'none' : 'strict'),
      domain: cookie.domain,
      path: '/',
      maxAge: maxAgeMs ?? undefined,
    },
  };
}

export function buildAccessTokenCookie(token: string): CookieOptions {
  const fifteenMin = 15 * 60 * 1000;
  return buildTokenCookie('access_token', token, fifteenMin, 'lax');
}

export function buildRefreshTokenCookie(token: string): CookieOptions {
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  return buildTokenCookie('refresh_token', token, thirtyDays, 'strict');
}

// ============================================================
// Default Export
// ============================================================

export default Object.freeze({
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  rotateRefreshToken,
  decodeToken,
  extractBearer,
  buildTokenCookie,
  buildAccessTokenCookie,
  buildRefreshTokenCookie,
});
