/**
 * Translation exclusively through a self-hosted LibreTranslate server.
 *
 * Configuration:
 * - `libretranslateUrl` database bot setting: base URL of the
 *   operator's own server. Empty = /translate disabled.
 * - LIBRETRANSLATE_API_KEY: optional, if the server requires a key;
 *   secrets stay in the environment.
 *
 * Rules (fail-closed, every deviation = "not configured"):
 * - https is required. http only for loopback (localhost, 127.0.0.0/8, ::1),
 *   private networks (10/8, 172.16/12, 192.168/16, fc00::/7) and
 *   single-label hostnames (for example the Docker service name
 *   `libretranslate`).
 * - No credentials in the URL (user:pass@host).
 * - Known public instances (PUBLIC_LIBRETRANSLATE_HOSTS) and the
 *   anonymization networks .onion/.i2p are rejected, including subdomains.
 */

import { settingString } from '@/bot/services/botConfig.service';

export const TRANSLATION_SERVICE_NAME = 'LibreTranslate';

/** Upper bound for the server response. */
export const MAX_RESPONSE_BYTES = 64 * 1024;

/** Upper bound for the text to translate (matches the option's setMaxLength). */
export const MAX_TEXT_LENGTH = 1000;

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Public LibreTranslate instances that must not be used.
 * Sources (retrieved 2026-11-19):
 * - current mirror list: https://docs.libretranslate.com/community/mirrors/
 *   (libretranslate.com, translate.cutie.dating, translate.fedilab.app, Tor/I2P)
 * - earlier mirror lists in the LibreTranslate README, tags v1.2.9, v1.3.11,
 *   v1.5.0, v1.6.0 (libretranslate.de, translate.argosopentech.com,
 *   libretranslate.pussthecat.org, translate.api.skitzen.com,
 *   translate.fortytwo-it.com, translate.terraprint.co,
 *   translate.foxhaven.cyou, libretranslate.eownerdead.dedyn.io,
 *   trans.zillyhuhn.com)
 * Subdomains are covered as well (for example portal.libretranslate.com).
 * The list guards against misconfiguration; it does not detect every
 * public server.
 */
export const PUBLIC_LIBRETRANSLATE_HOSTS: readonly string[] = [
  'libretranslate.com',
  'libretranslate.de',
  'translate.argosopentech.com',
  'translate.cutie.dating',
  'translate.fedilab.app',
  'libretranslate.pussthecat.org',
  'translate.api.skitzen.com',
  'translate.fortytwo-it.com',
  'translate.terraprint.co',
  'translate.foxhaven.cyou',
  'libretranslate.eownerdead.dedyn.io',
  'trans.zillyhuhn.com',
];

/** Top-level domains of public anonymization networks (Tor/I2P mirrors). */
const BLOCKED_TLDS: readonly string[] = ['onion', 'i2p'];

export class TranslationNotConfiguredError extends Error {
  constructor() {
    super('Translation is not configured');
    this.name = 'TranslationNotConfiguredError';
  }
}

export class TranslationFailedError extends Error {
  readonly status: number | undefined;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'TranslationFailedError';
    this.status = status;
  }
}

export interface TranslationResult {
  text: string;
}

export type TranslationConfig =
  | { status: 'disabled' }
  | { status: 'invalid'; reason: string }
  | { status: 'ready'; endpoint: URL; apiKey: string | undefined };

type Env = Record<string, string | undefined>;

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/\.+$/, '');
}

function isBlockedPublicHost(host: string): boolean {
  const tld = host.split('.').pop() ?? '';
  if (BLOCKED_TLDS.includes(tld)) return true;
  return PUBLIC_LIBRETRANSLATE_HOSTS.some(
    (blocked) => host === blocked || host.endsWith(`.${blocked}`),
  );
}

function parseIpv4(host: string): number[] | null {
  const parts = host.split('.');
  if (parts.length !== 4) return null;
  const octets = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : NaN));
  if (octets.some((octet) => Number.isNaN(octet) || octet > 255)) return null;
  return octets;
}

function isLocalOrPrivateIpv4(octets: number[]): boolean {
  const [a = -1, b = -1] = octets;
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  return false;
}

function isLocalOrPrivateIpv6(host: string): boolean {
  // URL provides IPv6 in square brackets, already normalized.
  const address = host.replace(/^\[|\]$/g, '');
  if (address === '::1') return true;
  const firstGroup = address.split(':')[0] ?? '';
  if (!/^[0-9a-f]{1,4}$/.test(firstGroup)) return false;
  // fc00::/7 = first byte 0xfc or 0xfd
  const firstByte = parseInt(firstGroup.padStart(4, '0').slice(0, 2), 16);
  return firstByte === 0xfc || firstByte === 0xfd;
}

/** True when unencrypted http is allowed for this host. */
export function isHttpAllowedHost(rawHost: string): boolean {
  const host = normalizeHostname(rawHost);
  if (!host) return false;
  if (host.startsWith('[')) return isLocalOrPrivateIpv6(host);
  const ipv4 = parseIpv4(host);
  if (ipv4) return isLocalOrPrivateIpv4(ipv4);
  if (host === 'localhost') return true;
  // Single-label hostname (Docker service name or similar): letters, digits, hyphen.
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host) && !/^\d+$/.test(host);
}

/**
 * Validates the configured LibreTranslate URL and returns the endpoint or
 * the rejection reason. The reason never contains the API key or URL
 * credentials. Without an explicit `env` (tests), the URL comes from the
 * `libretranslateUrl` database bot setting and the API key from the
 * environment.
 */
export function getTranslationConfig(env?: Env): TranslationConfig {
  const raw = (env ? env['LIBRETRANSLATE_URL'] : settingString('libretranslateUrl'))?.trim();
  if (!raw) return { status: 'disabled' };

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { status: 'invalid', reason: 'libretranslateUrl is not a valid URL' };
  }

  if (url.username || url.password) {
    return { status: 'invalid', reason: 'libretranslateUrl must not contain credentials' };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { status: 'invalid', reason: 'libretranslateUrl must use https' };
  }

  const host = normalizeHostname(url.hostname);
  if (!host) {
    return { status: 'invalid', reason: 'libretranslateUrl has no host' };
  }

  if (isBlockedPublicHost(host)) {
    return {
      status: 'invalid',
      reason: `libretranslateUrl points to a public LibreTranslate instance (${host}); only a self-hosted server is allowed`,
    };
  }

  if (url.protocol === 'http:' && !isHttpAllowedHost(url.hostname)) {
    return {
      status: 'invalid',
      reason:
        'libretranslateUrl must use https unless it points to localhost, a private network or a single-label host',
    };
  }

  const endpoint = new URL(url.href);
  endpoint.pathname = `${endpoint.pathname.replace(/\/+$/, '')}/translate`;
  endpoint.search = '';
  endpoint.hash = '';

  const apiKey = (env ?? process.env)['LIBRETRANSLATE_API_KEY']?.trim() || undefined;
  return { status: 'ready', endpoint, apiKey };
}

export function isTranslationConfigured(env?: Env): boolean {
  return getTranslationConfig(env).status === 'ready';
}

/** Reads the response body up to `limit` bytes and aborts beyond that. */
export async function readLimitedBody(
  response: Response,
  limit = MAX_RESPONSE_BYTES,
): Promise<string> {
  const declared = Number(response.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > limit) {
    await response.body?.cancel().catch(() => undefined);
    throw new TranslationFailedError('LibreTranslate response too large', response.status);
  }
  if (!response.body) return '';

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => undefined);
      throw new TranslationFailedError('LibreTranslate response too large', response.status);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Language codes of older LibreTranslate versions (before the upstream
 * language-code change of April 2025): they only know zh/zt/pb instead of zh-Hans/zh-Hant/pt-BR and
 * answer the new codes with HTTP 400. translateText then repeats the
 * request once with the legacy code instead of confronting the user
 * with an error. GET /languages on the server shows which codes
 * the operator's own server provides.
 */
export const LEGACY_LANGUAGE_CODES: Readonly<Record<string, string>> = Object.freeze({
  'zh-Hans': 'zh',
  'zh-Hant': 'zt',
  'pt-BR': 'pb',
});

export async function translateText(
  text: string,
  target: string,
  env?: Env,
): Promise<TranslationResult> {
  const config = getTranslationConfig(env);
  if (config.status !== 'ready') throw new TranslationNotConfiguredError();
  if (text.length > MAX_TEXT_LENGTH) {
    throw new TranslationFailedError('Text too long');
  }

  try {
    return await requestTranslation(config, text, target);
  } catch (error) {
    const legacy = LEGACY_LANGUAGE_CODES[target];
    if (legacy && error instanceof TranslationFailedError && error.status === 400) {
      return requestTranslation(config, text, legacy);
    }
    throw error;
  }
}

async function requestTranslation(
  config: Extract<TranslationConfig, { status: 'ready' }>,
  text: string,
  target: string,
): Promise<TranslationResult> {
  const body: Record<string, string> = {
    q: text,
    source: 'auto',
    target,
    format: 'text',
  };
  if (config.apiKey) body['api_key'] = config.apiKey;

  const response = await fetch(config.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: 'error',
  });
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    throw new TranslationFailedError(
      `LibreTranslate responded with ${response.status}`,
      response.status,
    );
  }

  const raw = await readLimitedBody(response);
  let data: { translatedText?: unknown };
  try {
    data = JSON.parse(raw) as { translatedText?: unknown };
  } catch {
    throw new TranslationFailedError('LibreTranslate returned invalid JSON', response.status);
  }
  if (typeof data.translatedText !== 'string') {
    throw new TranslationFailedError('LibreTranslate returned no text', response.status);
  }
  return { text: data.translatedText };
}
