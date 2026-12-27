import { settingString, settingValue } from '@/bot/services/botConfig.service';

import { de } from './catalogs/de';
import { en, type MessageKey } from './catalogs/en';

export type { MessageKey } from './catalogs/en';

/**
 * Internationalization (i18n) core.
 *
 * English is the default locale and the fallback for every missing
 * translation. To add a language, create `src/i18n/catalogs/<locale>.ts`
 * typed as `Record<MessageKey, string>`, then register it in
 * `SUPPORTED_LOCALES` and `catalogs` below. See
 * `docs/guides/internationalization.md` for the full checklist.
 */
export const catalogs = {
  en,
  de,
} as const;

/** Supported locales are derived from the catalog registry (single source). */
export type SupportedLocale = keyof typeof catalogs;
export const SUPPORTED_LOCALES = Object.keys(catalogs) as SupportedLocale[];

/**
 * Default locale from the database `defaultLocale` bot setting, read at
 * call time so runtime changes apply without code changes. English is the
 * fallback when the setting is missing or unsupported.
 */
export function defaultLocale(): SupportedLocale {
  return normalizeLocale(settingString('defaultLocale')) ?? 'en';
}

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/**
 * Normalizes a locale tag such as `de-DE`, `de_DE` or `en-GB` to a
 * supported locale. Returns `null` for unsupported or invalid values.
 */
export function normalizeLocale(value: unknown): SupportedLocale | null {
  if (typeof value !== 'string') return null;
  const primary = value.trim().toLowerCase().split(/[-_]/)[0];
  return isSupportedLocale(primary) ? primary : null;
}

/**
 * Picks the first supported locale from the given candidates (in priority
 * order) and falls back to English when none of them is supported.
 */
export function resolveLocale(...candidates: unknown[]): SupportedLocale {
  for (const candidate of candidates) {
    const locale = normalizeLocale(candidate);
    if (locale) return locale;
  }
  return defaultLocale();
}

/**
 * Parses an HTTP `Accept-Language` header and returns the best supported
 * locale, honouring quality values. Returns `null` when the header names
 * no supported language.
 */
export function parseAcceptLanguage(header: string | undefined | null): SupportedLocale | null {
  if (!header) return null;

  const entries = header
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(';');
      let quality = 1;
      for (const param of params) {
        const [name, rawValue] = param.trim().split('=');
        if (name === 'q') {
          const parsed = Number.parseFloat(rawValue ?? '');
          quality = Number.isNaN(parsed) ? 0 : parsed;
        }
      }
      return { tag: tag ?? '', quality, index };
    })
    .filter((entry) => entry.quality > 0 && entry.tag !== '*')
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const entry of entries) {
    const locale = normalizeLocale(entry.tag);
    if (locale) return locale;
  }
  return null;
}

export type TranslationParams = Record<string, string | number>;

/** Maximum length of a database catalog override text. */
export const MAX_OVERRIDE_LENGTH = 2000;

/**
 * Runtime-editable catalog texts from the database `i18nOverrides` bot
 * setting (#171): a JSON object `{ locale: { messageKey: text } }`
 * (a JSON string is also accepted). Overrides apply without a redeploy
 * once the bot settings cache refreshes. Safety rules, all falling back
 * to the shipped catalogs: unknown locales and message keys are
 * ignored, empty or overlong texts are ignored, and an override whose
 * `{placeholder}` set differs from the shipped English template is
 * ignored so interpolation can never break or drop values.
 */
export function catalogOverride(locale: SupportedLocale, key: MessageKey): string | null {
  let raw: unknown = settingValue('i18nOverrides');
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  if (!raw || typeof raw !== 'object') return null;
  const byLocale = (raw as Record<string, unknown>)[locale];
  if (!byLocale || typeof byLocale !== 'object') return null;
  const text = (byLocale as Record<string, unknown>)[key];
  if (typeof text !== 'string' || text.trim() === '' || text.length > MAX_OVERRIDE_LENGTH) {
    return null;
  }
  const expected = extractPlaceholders(en[key]);
  const actual = extractPlaceholders(text);
  if (expected.length !== actual.length || expected.some((name, i) => name !== actual[i])) {
    return null;
  }
  return text;
}

/**
 * Translates a message key for a locale, interpolating `{name}`
 * placeholders. Missing translations fall back to English; placeholders
 * without a matching parameter are left untouched so they stay visible
 * instead of silently disappearing.
 */
export function translate(
  locale: SupportedLocale,
  key: MessageKey,
  params?: TranslationParams,
): string {
  const template = catalogOverride(locale, key) ?? catalogs[locale][key] ?? en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export type Translator = (key: MessageKey, params?: TranslationParams) => string;

/** Translator for a Discord interaction (user locale, then guild locale). */
export function translatorForInteraction(interaction: {
  locale?: string | null;
  guildLocale?: string | null;
}): Translator {
  return createTranslator(resolveLocale(interaction.locale, interaction.guildLocale));
}

export function createTranslator(locale: SupportedLocale): Translator {
  return (key, params) => translate(locale, key, params);
}

/** Returns the sorted, de-duplicated placeholder names of a template. */
export function extractPlaceholders(template: string): string[] {
  const names = new Set<string>();
  for (const match of template.matchAll(/\{(\w+)\}/g)) {
    if (match[1]) names.add(match[1]);
  }
  return [...names].sort();
}

/**
 * Lists the message keys that are missing or empty in a catalog. The
 * `Record<MessageKey, string>` typing already prevents this for shipped
 * catalogs; this helper exists for tests and for validating catalogs that
 * are loaded dynamically in the future.
 */
export function findMissingKeys(catalog: Partial<Record<MessageKey, string>>): MessageKey[] {
  return (Object.keys(en) as MessageKey[]).filter((key) => {
    const value = catalog[key];
    return value === undefined || value.trim() === '';
  });
}

/**
 * Description localizations for a slash command, from the message catalogs
 * (`bot.command.<name>.description`). Every registered command has an
 * English and a German description; additional locales are picked up
 * automatically once their catalog carries the key. Returns `null` when
 * the command has no catalog entry, so registration never invents text.
 */
export function commandDescriptionLocalizations(
  commandName: string,
): Partial<Record<SupportedLocale, string>> | null {
  return localizationsForKey(`bot.command.${commandName}.description`);
}

/**
 * Description localizations for one slash command option or subcommand,
 * from the message catalogs
 * (`bot.command.<name>.option.<path>.description`, where the path joins
 * subcommand and option names with dots, for example `resolve.decision`).
 * Returns `null` when the option has no catalog entry, so registration
 * never invents text.
 */
export function commandOptionDescriptionLocalizations(
  commandName: string,
  optionPath: string,
): Partial<Record<SupportedLocale, string>> | null {
  return localizationsForKey(`bot.command.${commandName}.option.${optionPath}.description`);
}

/**
 * Name localizations for one slash command choice, from the message
 * catalogs (`bot.command.<name>.option.<path>.choice.<value>.name`, where
 * the path joins subcommand and option names with dots and the value is
 * the registered choice value, for example `resolve.decision` /
 * `accepted`). Returns `null` when the choice has no catalog entry, so
 * registration never invents text.
 */
export function commandChoiceNameLocalizations(
  commandName: string,
  optionPath: string,
  choiceValue: string | number,
): Partial<Record<SupportedLocale, string>> | null {
  return localizationsForKey(
    `bot.command.${commandName}.option.${optionPath}.choice.${choiceValue}.name`,
  );
}

function localizationsForKey(keyText: string): Partial<Record<SupportedLocale, string>> | null {
  const key = keyText as MessageKey;
  if (!(key in en)) return null;
  const localizations: Partial<Record<SupportedLocale, string>> = {};
  for (const locale of SUPPORTED_LOCALES) {
    if (locale === 'en') continue;
    const value = catalogs[locale][key];
    if (value) localizations[locale] = value;
  }
  return Object.keys(localizations).length > 0 ? localizations : null;
}

/** One choice entry of a serialized slash command option. */
export interface LocalizableCommandChoice {
  name?: unknown;
  value?: unknown;
  name_localizations?: Partial<Record<SupportedLocale, string>>;
  [key: string]: unknown;
}

/** One option entry of a serialized slash command payload. */
export interface LocalizableCommandOption {
  name?: unknown;
  options?: unknown;
  choices?: unknown;
  description_localizations?: Partial<Record<SupportedLocale, string>>;
  [key: string]: unknown;
}

/**
 * Adds `description_localizations` from the message catalogs to every
 * option and subcommand of a serialized slash command payload, in place.
 * Options without a catalog entry keep their registered English
 * description only. Additional locales are picked up automatically once
 * their catalog carries the keys.
 */
export function localizeCommandOptionDescriptions(
  commandName: string,
  options: unknown,
  parentPath = '',
): void {
  if (!Array.isArray(options)) return;
  for (const entry of options as LocalizableCommandOption[]) {
    if (!entry || typeof entry !== 'object' || typeof entry.name !== 'string') continue;
    const optionPath = parentPath ? `${parentPath}.${entry.name}` : entry.name;
    const localizations = commandOptionDescriptionLocalizations(commandName, optionPath);
    if (localizations) entry.description_localizations = localizations;
    localizeCommandOptionDescriptions(commandName, entry.options, optionPath);
  }
}

/**
 * Adds `name_localizations` from the message catalogs to every choice of
 * every option of a serialized slash command payload, in place. Choices
 * without a catalog entry keep their registered English name only.
 * Additional locales are picked up automatically once their catalog
 * carries the keys.
 */
export function localizeCommandChoices(
  commandName: string,
  options: unknown,
  parentPath = '',
): void {
  if (!Array.isArray(options)) return;
  for (const entry of options as LocalizableCommandOption[]) {
    if (!entry || typeof entry !== 'object' || typeof entry.name !== 'string') continue;
    const optionPath = parentPath ? `${parentPath}.${entry.name}` : entry.name;
    if (Array.isArray(entry.choices)) {
      for (const choice of entry.choices as LocalizableCommandChoice[]) {
        if (!choice || typeof choice !== 'object') continue;
        if (typeof choice.value !== 'string' && typeof choice.value !== 'number') continue;
        const localizations = commandChoiceNameLocalizations(commandName, optionPath, choice.value);
        if (localizations) choice.name_localizations = localizations;
      }
    }
    localizeCommandChoices(commandName, entry.options, optionPath);
  }
}

/**
 * Translator stored in `res.locals` by the locale middleware, with an
 * English fallback for handlers that run without it.
 */
export function translatorFromLocals(locals: Record<string, unknown>): Translator {
  const candidate = locals['t'];
  return typeof candidate === 'function' ? (candidate as Translator) : createTranslator('en');
}
