/**
 * Shared guild settings source for the `/setup` command and the dashboard
 * Setup page (issue #172). Both pathways validate through this module, so
 * defaults, limits and permission requirements cannot drift apart.
 *
 * Localisation: setup texts live in the central i18n catalogs
 * (`bot.setup.*` keys in `src/i18n/catalogs/`, issue #171); locale types
 * and resolution come from `@/i18n` so there is a single source.
 */
import { settingString } from '@/bot/services/botConfig.service';
import { SUPPORTED_LOCALES, defaultLocale, translate } from '@/i18n';
import type { MessageKey, SupportedLocale } from '@/i18n';

export { SUPPORTED_LOCALES, resolveLocale } from '@/i18n';
export type { SupportedLocale } from '@/i18n';

export interface GuildSettings {
  locale: SupportedLocale;
  prefix: string;
  welcomeEnabled: boolean;
  welcomeChannelId: string | null;
  logChannelId: string | null;
  antiLinkEnabled: boolean;
  joinRoleId: string | null;
}

/**
 * Defaults for a guild without stored settings. Locale and prefix come
 * from the database bot settings (`defaultLocale`, `defaultPrefix`) at
 * call time; feature toggles default to off and are stored per guild in
 * the database once changed through `/setup` or the dashboard.
 */
export function defaultGuildSettings(): GuildSettings {
  const prefix = settingString('defaultPrefix');
  return {
    locale: defaultLocale(),
    prefix: /^[^\s]{1,5}$/.test(prefix) ? prefix : '!',
    welcomeEnabled: false,
    welcomeChannelId: null,
    logChannelId: null,
    antiLinkEnabled: false,
    joinRoleId: null,
  };
}

/** @deprecated Use {@link defaultGuildSettings} so database defaults stay dynamic. */
export const DEFAULT_GUILD_SETTINGS: GuildSettings = defaultGuildSettings();

/** Discord permission required to change settings in Discord. */
export const SETUP_REQUIRED_PERMISSION = 'ManageGuild' as const;
/** Dashboard roles allowed to change settings in the panel. */
export const SETUP_DASHBOARD_ROLES = ['admin', 'moderator'] as const;

export type GuildSettingsPatch = Partial<GuildSettings>;

export interface SettingsValidationError {
  field: keyof GuildSettings;
  message: string;
}

const SNOWFLAKE_PATTERN = /^\d{16,20}$/;
const PREFIX_PATTERN = /^[^\s]{1,5}$/;

export function isSnowflake(value: string): boolean {
  return SNOWFLAKE_PATTERN.test(value);
}

/**
 * Validates a patch coming from either pathway. Unknown keys are rejected by
 * the callers' parsers; here every known field is type- and range-checked.
 */
export function validateGuildSettingsPatch(patch: GuildSettingsPatch): SettingsValidationError[] {
  const errors: SettingsValidationError[] = [];

  if (patch.locale !== undefined && !SUPPORTED_LOCALES.includes(patch.locale)) {
    errors.push({
      field: 'locale',
      message: `Locale must be one of: ${SUPPORTED_LOCALES.join(', ')}.`,
    });
  }
  if (patch.prefix !== undefined && !PREFIX_PATTERN.test(patch.prefix)) {
    errors.push({
      field: 'prefix',
      message: 'Prefix must be 1-5 characters without spaces.',
    });
  }
  for (const field of ['welcomeChannelId', 'logChannelId', 'joinRoleId'] as const) {
    const value = patch[field];
    if (value !== undefined && value !== null && !isSnowflake(value)) {
      errors.push({ field, message: `${field} must be a Discord ID or empty.` });
    }
  }
  for (const field of ['welcomeEnabled', 'antiLinkEnabled'] as const) {
    if (patch[field] !== undefined && typeof patch[field] !== 'boolean') {
      errors.push({ field, message: `${field} must be true or false.` });
    }
  }
  return errors;
}

export function mergeGuildSettings(
  current: GuildSettings,
  patch: GuildSettingsPatch,
): GuildSettings {
  return { ...current, ...patch };
}

/** Parses stored JSON (Prefix.metadata.setup) back into typed settings. */
export function parseStoredGuildSettings(
  stored: unknown,
  prefixColumn?: string | null,
): GuildSettings {
  const base: GuildSettings = {
    ...defaultGuildSettings(),
    ...(prefixColumn ? { prefix: prefixColumn } : {}),
  };
  if (!stored || typeof stored !== 'object') return base;
  const raw = stored as Record<string, unknown>;
  const candidate: GuildSettingsPatch = {};
  if (typeof raw['locale'] === 'string') candidate.locale = raw['locale'] as SupportedLocale;
  if (typeof raw['prefix'] === 'string') candidate.prefix = raw['prefix'];
  if (typeof raw['welcomeEnabled'] === 'boolean') candidate.welcomeEnabled = raw['welcomeEnabled'];
  if (typeof raw['welcomeChannelId'] === 'string' || raw['welcomeChannelId'] === null) {
    candidate.welcomeChannelId = raw['welcomeChannelId'] as string | null;
  }
  if (typeof raw['logChannelId'] === 'string' || raw['logChannelId'] === null) {
    candidate.logChannelId = raw['logChannelId'] as string | null;
  }
  if (typeof raw['antiLinkEnabled'] === 'boolean')
    candidate.antiLinkEnabled = raw['antiLinkEnabled'];
  if (typeof raw['joinRoleId'] === 'string' || raw['joinRoleId'] === null) {
    candidate.joinRoleId = raw['joinRoleId'] as string | null;
  }
  // Invalid stored values fall back to defaults instead of breaking setup.
  const valid: GuildSettingsPatch = { ...candidate };
  for (const error of validateGuildSettingsPatch(candidate)) {
    delete valid[error.field];
  }
  return mergeGuildSettings(base, valid);
}

export interface GuildSettingsRepository {
  load(guildId: string): Promise<GuildSettings>;
  save(guildId: string, settings: GuildSettings): Promise<void>;
}

export type ApplySettingsResult =
  { ok: true; settings: GuildSettings } | { ok: false; errors: SettingsValidationError[] };

/**
 * The single write path used by `/setup` and by the dashboard Setup page.
 */
export async function applyGuildSettingsPatch(
  repository: GuildSettingsRepository,
  guildId: string,
  patch: GuildSettingsPatch,
): Promise<ApplySettingsResult> {
  const errors = validateGuildSettingsPatch(patch);
  if (errors.length > 0) return { ok: false, errors };
  const current = await repository.load(guildId);
  const settings = mergeGuildSettings(current, patch);
  await repository.save(guildId, settings);
  return { ok: true, settings };
}

export type SetupMessageKey =
  | 'title'
  | 'description'
  | 'locale'
  | 'prefix'
  | 'welcome'
  | 'welcomeChannel'
  | 'logChannel'
  | 'antiLink'
  | 'joinRole'
  | 'enabled'
  | 'disabled'
  | 'notSet'
  | 'saved'
  | 'guildOnly'
  | 'missingPermission'
  | 'invalid'
  | 'chooseAction'
  | 'toggleWelcome'
  | 'toggleAntiLink'
  | 'setLocale'
  | 'setPrefix'
  | 'setChannels'
  | 'prefixModalTitle'
  | 'prefixLabel'
  | 'channelsModalTitle'
  | 'welcomeChannelLabel'
  | 'logChannelLabel'
  | 'joinRoleLabel';

export function setupMessage(locale: SupportedLocale, key: SetupMessageKey): string {
  return translate(locale, `bot.setup.${key}` as MessageKey);
}
