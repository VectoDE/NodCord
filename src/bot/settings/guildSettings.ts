/**
 * Shared guild settings source for the `/setup` command and the dashboard
 * Setup page (issue #172). Both pathways validate through this module, so
 * defaults, limits and permission requirements cannot drift apart.
 *
 * Localisation: `en` and `de` ship today; adding a language means adding one
 * entry to `SUPPORTED_LOCALES` and one dictionary to `SETUP_MESSAGES`
 * (see issue #171).
 */
export const SUPPORTED_LOCALES = ['en', 'de'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export interface GuildSettings {
  locale: SupportedLocale;
  prefix: string;
  welcomeEnabled: boolean;
  welcomeChannelId: string | null;
  logChannelId: string | null;
  antiLinkEnabled: boolean;
  joinRoleId: string | null;
}

export const DEFAULT_GUILD_SETTINGS: GuildSettings = {
  locale: 'en',
  prefix: '!',
  welcomeEnabled: false,
  welcomeChannelId: null,
  logChannelId: null,
  antiLinkEnabled: false,
  joinRoleId: null,
};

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
    ...DEFAULT_GUILD_SETTINGS,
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

const SETUP_MESSAGES = {
  en: {
    title: 'Server setup',
    description: 'Choose a setting to change. Changes apply immediately.',
    locale: 'Language',
    prefix: 'Prefix',
    welcome: 'Welcome messages',
    welcomeChannel: 'Welcome channel',
    logChannel: 'Log channel',
    antiLink: 'Anti-link protection',
    joinRole: 'Join role',
    enabled: 'enabled',
    disabled: 'disabled',
    notSet: 'not set',
    saved: 'Settings saved.',
    guildOnly: 'Setup can only be used inside a server.',
    missingPermission: 'You need the Manage Server permission to change settings.',
    invalid: 'That value is not valid.',
    chooseAction: 'What do you want to change?',
    toggleWelcome: 'Toggle welcome messages',
    toggleAntiLink: 'Toggle anti-link protection',
    setLocale: 'Set language',
    setPrefix: 'Set prefix',
    setChannels: 'Set channels / role IDs',
    prefixModalTitle: 'Set prefix',
    prefixLabel: 'Prefix (1-5 characters, no spaces)',
    channelsModalTitle: 'Channels and join role',
    welcomeChannelLabel: 'Welcome channel ID (empty = none)',
    logChannelLabel: 'Log channel ID (empty = none)',
    joinRoleLabel: 'Join role ID (empty = none)',
  },
  de: {
    title: 'Server-Einrichtung',
    description: 'Wähle eine Einstellung. Änderungen gelten sofort.',
    locale: 'Sprache',
    prefix: 'Präfix',
    welcome: 'Willkommensnachrichten',
    welcomeChannel: 'Willkommenskanal',
    logChannel: 'Log-Kanal',
    antiLink: 'Anti-Link-Schutz',
    joinRole: 'Beitrittsrolle',
    enabled: 'aktiviert',
    disabled: 'deaktiviert',
    notSet: 'nicht gesetzt',
    saved: 'Einstellungen gespeichert.',
    guildOnly: 'Die Einrichtung geht nur in einem Server.',
    missingPermission:
      'Du brauchst die Berechtigung „Server verwalten“, um Einstellungen zu ändern.',
    invalid: 'Dieser Wert ist ungültig.',
    chooseAction: 'Was möchtest du ändern?',
    toggleWelcome: 'Willkommensnachrichten umschalten',
    toggleAntiLink: 'Anti-Link-Schutz umschalten',
    setLocale: 'Sprache festlegen',
    setPrefix: 'Präfix festlegen',
    setChannels: 'Kanal-/Rollen-IDs festlegen',
    prefixModalTitle: 'Präfix festlegen',
    prefixLabel: 'Präfix (1-5 Zeichen, keine Leerzeichen)',
    channelsModalTitle: 'Kanäle und Beitrittsrolle',
    welcomeChannelLabel: 'Willkommenskanal-ID (leer = keiner)',
    logChannelLabel: 'Log-Kanal-ID (leer = keiner)',
    joinRoleLabel: 'Beitrittsrollen-ID (leer = keine)',
  },
} as const;

export type SetupMessageKey = keyof (typeof SETUP_MESSAGES)['en'];

export function setupMessage(locale: SupportedLocale, key: SetupMessageKey): string {
  return SETUP_MESSAGES[locale][key] ?? SETUP_MESSAGES.en[key];
}

export function resolveLocale(value: string | null | undefined): SupportedLocale {
  if (value && (SUPPORTED_LOCALES as readonly string[]).includes(value)) {
    return value as SupportedLocale;
  }
  if (value?.toLowerCase().startsWith('de')) return 'de';
  return 'en';
}
