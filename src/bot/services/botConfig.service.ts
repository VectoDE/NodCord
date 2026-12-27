/**
 * Database-backed dynamic bot configuration (issue #203).
 *
 * Owner rule: dynamic configuration, settings, limits, texts and feature
 * flags live in the database (`bot_setting` table) and are changeable at
 * runtime; environment variables are only for secrets and the database
 * connection. Values are cached in memory, loaded at bot startup and
 * refreshed periodically, so synchronous command code can read them.
 * Missing or invalid rows fall back to the documented defaults below.
 * Dangerous feature gates default to `false` (fail closed).
 */

export interface BotSettingStore {
  findMany: () => Promise<Array<{ key: string; value: unknown }>>;
  upsert: (args: {
    where: { key: string };
    create: { key: string; value: unknown; description?: string };
    update: { value: unknown };
  }) => Promise<unknown>;
}

export const BOT_SETTING_DEFAULTS: Readonly<Record<string, unknown>> = {
  ownerId: '',
  apiBaseUrl: 'http://localhost:3000',
  adminAuditChannelId: '',
  evalEnabled: false,
  databaseQueryEnabled: false,
  deployRestartEnabled: false,
  dictionaryApiBaseUrl: 'https://api.dictionaryapi.dev/api/v2/entries/en',
  weatherGeocodingApiBaseUrl: 'https://geocoding-api.open-meteo.com/v1/search',
  weatherApiBaseUrl: 'https://api.open-meteo.com/v1/forecast',
  weatherLanguage: 'en',
  xpCooldownMs: 60_000,
  xpPerMessage: 15,
  repCooldownMs: 12 * 60 * 60 * 1000,
  verifyTtlMs: 10 * 60_000,
  defaultWelcomeMessage: 'Welcome {user} to {server}!',
  adminConfirmTimeoutMs: 30_000,
  adminAuditBufferLimit: 200,
  moderationActionsPerMinute: 10,
  purgeActionsPerMinute: 3,
  settingsRefreshMs: 60_000,
  defaultLocale: 'en',
  defaultPrefix: '!',
  guildPrefixCacheTtlMs: 60_000,
  aiProvider: 'huggingface',
  aiModel: 'mistralai/Mistral-7B-Instruct-v0.2',
  aiEndpoint: '',
  aiTimeoutMs: 25_000,
  smsProvider: 'twilio',
  smsBaseUrl: 'https://api.twilio.com',
  smsFrom: '',
  smsMaxRetries: 3,
  smsRetryDelayMs: 300,
  smsRateLimitMs: 500,
  // Status/version labels reported by the API and monitor (#204).
  serviceName: 'application',
  apiStatus: 'unknown',
  apiVersion: '',
  databaseStatus: 'unknown',
  cloudnetStatus: 'unknown',
  cloudnetVersion: '',
  cloudnetNodes: [],
  cloudnetServices: [],
  // SMTP configuration; only the passwords stay in the environment (#204).
  smtpHost: '',
  smtpPort: 587,
  smtpSecure: false,
  smtpUser: '',
  contactEmail: '',
  contactSmtpHost: '',
  contactSmtpPort: 587,
  contactSmtpSecure: false,
  contactSmtpUser: '',
  // Stripe checkout redirect URLs; keys/secrets stay in env (#204).
  stripeSuccessUrl: '/success',
  stripeCancelUrl: '/cancel',
  // Public Discord IDs/URLs (not secrets) (#204).
  discordReportChannelId: '',
  discordSupportServerUrl: 'https://discord.gg/',
  // JWT claims and lifetimes; signing keys/secrets stay in env (#204).
  // Changing issuer/audience invalidates previously issued tokens.
  jwtIssuer: 'nodcord',
  jwtAudience: 'nodcord-app',
  jwtAccessExpires: '15m',
  jwtRefreshExpires: '30d',
  jwtClockToleranceSec: 5,
  // JWT signing algorithm (#204 key-rotation review): only HS256/RS256
  // are accepted and anything else fails closed in jwt.util. Switching
  // it invalidates issued tokens and requires the matching key/secret
  // to be provisioned in the environment first.
  jwtAlgorithm: 'HS256',
  // Runtime-editable message catalog overrides (#171): a JSON object
  // { locale: { messageKey: text } }. Invalid entries fall back to the
  // shipped catalogs; see src/i18n/index.ts.
  i18nOverrides: {},
  // Discord application/guild IDs (not secrets) and the self-hosted
  // LibreTranslate base URL; the API key stays in the environment (#204).
  discordClientId: '',
  discordDevGuildId: '',
  libretranslateUrl: '',
  // Token cookie flags (#171): empty domain means no Domain attribute;
  // `cookieSecure: null` means automatic (Secure in production, off
  // otherwise), preserving the previous environment default. Set the
  // row to true/false only to override that automatic behaviour.
  cookieDomain: '',
  cookieSecure: null,
  // Retention of revoked /translate consents in days (default 1095;
  // have the period confirmed by a lawyer).
  translationConsentRetentionDays: 1095,
};

const cache = new Map<string, unknown>();
let store: BotSettingStore | null = null;
let refreshTimer: ReturnType<typeof setInterval> | null = null;

async function defaultStore(): Promise<BotSettingStore> {
  const { default: prisma } = await import('@/services/prisma.service');
  return (prisma as unknown as { botSetting: BotSettingStore }).botSetting;
}

/** Loads all settings from the database into the cache. */
export async function loadBotSettings(injected?: BotSettingStore): Promise<number> {
  store = injected ?? (await defaultStore());
  const rows = await store.findMany();
  cache.clear();
  for (const row of rows) cache.set(row.key, row.value);
  return rows.length;
}

/** Reloads settings; failures keep the previous cache (fail closed). */
export async function refreshBotSettings(): Promise<boolean> {
  try {
    await loadBotSettings(store ?? undefined);
    return true;
  } catch {
    return false;
  }
}

/** Starts periodic refresh so database changes apply at runtime. */
export function startBotSettingsRefresh(): void {
  if (refreshTimer) return;
  refreshTimer = setInterval(
    () => {
      void refreshBotSettings();
    },
    settingNumber('settingsRefreshMs', 60_000, 5_000),
  );
  refreshTimer.unref?.();
}

export function stopBotSettingsRefresh(): void {
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = null;
}

/** Writes one setting to the database and updates the cache immediately. */
export async function setBotSetting(key: string, value: unknown): Promise<void> {
  const target = store ?? (await defaultStore());
  store = target;
  await target.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
  cache.set(key, value);
}

/** Test helper: seeds the cache without a database. */
export function setBotSettingsCacheForTests(values: Record<string, unknown>): void {
  cache.clear();
  for (const [key, value] of Object.entries(values)) cache.set(key, value);
}

/** Raw cached value (or documented default) for structured settings. */
export function settingValue(key: string): unknown {
  return cache.has(key) ? cache.get(key) : BOT_SETTING_DEFAULTS[key];
}

export function settingString(key: string, fallback?: string): string {
  const value = cache.get(key);
  if (typeof value === 'string' && value.trim()) return value.trim();
  const fallbackValue = fallback ?? BOT_SETTING_DEFAULTS[key];
  return typeof fallbackValue === 'string' ? fallbackValue : '';
}

export function settingNumber(key: string, fallback?: number, min = 0): number {
  const value = cache.get(key);
  const numeric = typeof value === 'number' ? value : Number(value);
  if (value !== undefined && Number.isFinite(numeric) && numeric >= min) return numeric;
  const fallbackValue = fallback ?? BOT_SETTING_DEFAULTS[key];
  return typeof fallbackValue === 'number' ? fallbackValue : min;
}

export function settingBoolean(key: string): boolean {
  const value = cache.get(key);
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return BOT_SETTING_DEFAULTS[key] === true;
}

/** Base URL without trailing slashes, for building API URLs. */
export function settingBaseUrl(key: string): string {
  return settingString(key).replace(/\/+$/, '');
}
