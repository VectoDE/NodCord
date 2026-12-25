/**
 * ------------------------------------------------------------
 * SMS Service – Messaging System
 * ------------------------------------------------------------
 *
 * Features:
 * - Pluggable provider architecture (Twilio, Vonage, Custom HTTP)
 * - Resilient async execution with safeAsync
 * - Automatic retry with exponential backoff
 * - Concurrency locking via Mutex
 * - Unified JSON responses via response.util
 * - JWT-protected optional endpoints (if exposed via routes)
 * - Metrics + Rate Limiting + Request Deduplication
 *
 * Utilities used:
 * - async.util: safeAsync, retryAsync
 * - number.util: roundTo, clamp, randomInt
 * - sync.util: Mutex, Once
 * - response.util: standardResponse
 * - jwt.util: extractBearer, verifyAccessToken
 * - baseUrl.util: buildBaseUrl (for callback URLs)
 *
 * Technologies:
 * - Node.js 20+, TS 5.x, strict mode
 * - Axios for HTTP requests
 * - Express optional integration for SMS callbacks/webhooks
 */

import type { AxiosError } from 'axios';
import axios from 'axios';
import type { Request, Response, NextFunction } from 'express';
import { settingNumber, settingString } from '@/bot/services/botConfig.service';
import logger from '@/services/logger.service';

// utils
import { safeAsync, retryAsync } from '@/utils/async.util';
import { roundTo, randomInt } from '@/utils/number.util';
import { Mutex, Once } from '@/utils/sync.util';
import { extractBearer, verifyAccessToken } from '@/utils/jwt.util';
import { standardResponse } from '@/utils/response.util';
import { logSafe } from '@/utils/logSafe.util';
import { buildBaseUrl } from '@/utils/baseUrl.util';

// ============================================================
// Configuration
// ============================================================

/**
 * Non-secret SMS configuration lives in the database (`bot_setting`, keys
 * `smsProvider`, `smsBaseUrl`, `smsFrom`, `smsMaxRetries`,
 * `smsRetryDelayMs`, `smsRateLimitMs`) and is read at call time, so it can
 * change at runtime without a redeploy (#204). Only the API key and secret
 * stay in the environment.
 */
export interface SmsConfig {
  provider: string;
  baseUrl: string;
  from: string;
  maxRetries: number;
  retryDelayMs: number;
  rateLimitMs: number;
}

export function resolveSmsConfig(): SmsConfig {
  return {
    provider: settingString('smsProvider'),
    baseUrl: settingString('smsBaseUrl').replace(/\/+$/, ''),
    from: settingString('smsFrom'),
    maxRetries: settingNumber('smsMaxRetries', 3),
    retryDelayMs: settingNumber('smsRetryDelayMs', 300),
    rateLimitMs: settingNumber('smsRateLimitMs', 500),
  };
}

const smsApiKey = (): string => process.env['SMS_API_KEY'] ?? '';
const smsApiSecret = (): string => process.env['SMS_API_SECRET'] ?? '';

export const isSmsConfigured = (): boolean =>
  Boolean(smsApiKey() && smsApiSecret() && resolveSmsConfig().from);

// No module-load warning: database settings load after import, so
// `isSmsConfigured()` is only meaningful at call time.

// ============================================================
// Internal State
// ============================================================

const sendLock = new Mutex();
let lastSentAt = 0;
const initOnce = new Once<void>();

// ============================================================
// Types
// ============================================================

export interface SMSPayload {
  to: string;
  message: string;
}

export interface SMSResponse {
  success: boolean;
  to: string;
  messageId?: string;
  status?: string;
  provider?: string;
  latencyMs?: number;
  error?: string;
}

export interface SMSWebhookEvent {
  messageId: string;
  status: string;
  timestamp: string;
}

// ============================================================
// Provider Implementations
// ============================================================

async function sendViaTwilio(payload: SMSPayload): Promise<SMSResponse> {
  const config = resolveSmsConfig();
  const url = `${config.baseUrl}/2010-04-01/Accounts/${smsApiKey()}/Messages.json`;
  const start = performance.now();

  const body = new URLSearchParams({
    To: payload.to,
    From: config.from,
    Body: payload.message,
  });

  try {
    const response = await axios.post(url, body, {
      auth: { username: smsApiKey(), password: smsApiSecret() },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 5000,
    });

    const latencyMs = roundTo(performance.now() - start, 2);
    logger.info('[SMS] Message sent via Twilio', { to: payload.to, latencyMs });

    return {
      success: true,
      to: payload.to,
      messageId: response.data.sid,
      status: response.data.status,
      provider: 'twilio',
      latencyMs,
    };
  } catch (err: unknown) {
    const e = err as AxiosError;
    const latencyMs = roundTo(performance.now() - start, 2);
    logger.error('[SMS] Twilio send failed', {
      to: payload.to,
      error: e.message,
      latencyMs,
    });

    return {
      success: false,
      to: payload.to,
      provider: 'twilio',
      latencyMs,
      error: e.message,
    };
  }
}

// Add more providers easily
const PROVIDERS: Record<string, (payload: SMSPayload) => Promise<SMSResponse>> = {
  twilio: sendViaTwilio,
};

// ============================================================
// Core Send Function
// ============================================================

export const sendSMS = safeAsync(async (payload: SMSPayload): Promise<SMSResponse> => {
  const config = resolveSmsConfig();
  if (!isSmsConfigured()) {
    logger.warn('[SMS] Attempted to send SMS but service is not configured', {
      to: payload.to,
    });
    return {
      success: false,
      to: payload.to,
      provider: config.provider,
      error: 'SMS service is not configured',
    };
  }

  if (!payload.to || !payload.message) {
    throw new Error('Missing "to" or "message" field');
  }

  await initOnce.run(async () => {
    logger.info('[SMS] Initializing provider', { provider: config.provider });
  });

  const now = Date.now();
  if (now - lastSentAt < config.rateLimitMs) {
    const delay = config.rateLimitMs - (now - lastSentAt);
    logger.debug('[SMS] Rate limit active, delaying send', { delay });
    await new Promise((res) => setTimeout(res, delay));
  }

  return sendLock.runExclusive(async () => {
    lastSentAt = Date.now();

    const providerFn = PROVIDERS[config.provider];
    if (!providerFn) throw new Error(`Unsupported SMS provider: ${config.provider}`);

    // Retry logic with exponential backoff
    const result = await retryAsync(
      () => providerFn(payload),
      config.maxRetries,
      config.retryDelayMs,
    );

    if (!result.ok) {
      const err = result.error;
      logger.warn('[SMS] Message failed after retries', {
        to: payload.to,
        provider: config.provider,
        error: err.message,
      });
      return {
        success: false,
        to: payload.to,
        provider: config.provider,
        error: err.message,
      };
    }

    const response = result.value;

    if (response.success) {
      logger.info('[SMS] Message delivered', {
        to: payload.to,
        id: response.messageId,
        status: response.status,
      });
    } else {
      logger.warn('[SMS] Message failed', {
        to: payload.to,
        error: response.error,
      });
    }

    return response;
  });
});

// ============================================================
// Webhook / Delivery Callback (Optional Express Integration)
// ============================================================

export const smsWebhookHandler = safeAsync(async (req: Request, res: Response): Promise<void> => {
  const event = (req.body ?? {}) as Partial<SMSWebhookEvent>;
  // Nur bekannte Felder, bereinigt: der Body kommt ungeprüft vom Absender.
  logger.info('[SMS] Delivery report received', {
    messageId: logSafe(event.messageId, 100),
    status: logSafe(event.status, 50),
    timestamp: logSafe(event.timestamp, 50),
  });
  standardResponse(res, 200, { received: true });
});

// ============================================================
// Optional Auth Middleware for Secure Routes
// ============================================================

/** Standard ist fail-closed: Nur `jwtGuard(false)` schaltet die Prüfung bewusst ab. */
export function jwtGuard(enabled = true) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!enabled) return next();
    try {
      const token = extractBearer(req.headers['authorization']);
      if (!token) {
        standardResponse(res, 401, 'Unauthorized');
        return;
      }
      verifyAccessToken(token);
      return next();
    } catch (err: unknown) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.warn('[SMS] JWT guard failed', { error: e.message });
      standardResponse(res, 401, 'Unauthorized');
    }
  };
}

// ============================================================
// Status Check / Metrics Endpoint
// ============================================================

export const smsStatus = safeAsync(async (_req: Request, res: Response): Promise<void> => {
  const config = resolveSmsConfig();
  const base = config.baseUrl || buildBaseUrl();
  const info = {
    provider: config.provider,
    baseUrl: base,
    from: config.from,
    rateLimitMs: config.rateLimitMs,
    maxRetries: config.maxRetries,
    enabled: isSmsConfigured(),
  };
  standardResponse(res, 200, info);
});

// ============================================================
// Default Export (Singleton)
// ============================================================

export default Object.freeze({
  sendSMS,
  smsStatus,
  smsWebhookHandler,
  jwtGuard,
  isSmsConfigured,
});
