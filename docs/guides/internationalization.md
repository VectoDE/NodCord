# Internationalization (i18n) and Language Standard

NodCord is bilingual: **English is the default**, German is available for
user-facing text, and the catalog structure is prepared for further
languages.

## Language standard

- **English** is used for everything in the repository: code,
  identifiers, comments, commit messages, issues, pull requests,
  documentation, README, templates, release notes, changelog, error and
  log messages, and configuration comments.
- **Other languages** (German first) exist only as user-facing text in
  the message catalogs: bot replies, command descriptions, dashboard
  and demo pages, and user-facing error messages. German repository
  text outside the catalogs is converted to English.
- User-facing strings are never hard-coded in bot commands, views, or
  routers. They live in the message catalogs under `src/i18n/catalogs/`
  and are referenced by typed message keys.
- Established technical terms stay untranslated where that matches the
  platform terminology (for example Discord's "Slash Command" and
  "Gateway" in the German catalog). Do not invent translations for
  technical terms; check the platform's own wording first.

## How locales are resolved

Supported locales: `en` (default and fallback) and `de`.

Web client (`src/i18n/locale.middleware.ts`), in priority order:

1. Explicit language choice via `?lang=en` or `?lang=de` on any client
   URL. The choice is stored in the `nodcord_locale` cookie (one year,
   `httpOnly`, `SameSite=Lax`, `Secure` on HTTPS requests).
2. The stored `nodcord_locale` cookie.
3. The `Accept-Language` request header (quality values are honoured).
4. The database `defaultLocale` bot setting (`en` or `de`).
5. English.

Views and handlers receive `locale`, a bound translator `t`, and
`supportedLocales` via `res.locals`. In EJS templates, render text with
`<%= t('client.error.notFound') %>` instead of hard-coding strings.

Discord bot: commands resolve the locale from the interaction
(`interaction.locale`, then `interaction.guildLocale`) with
`resolveLocale(...)` from `src/i18n`, falling back to English. Command
descriptions additionally register Discord localizations
(`setDescriptionLocalizations`) from the same catalogs.

## Message catalogs

- `src/i18n/catalogs/en.ts` is the source catalog. It defines the
  `MessageKey` type; English is the fallback for every missing
  translation.
- `src/i18n/catalogs/de.ts` is typed as `Record<MessageKey, string>`, so
  a missing or misspelled key fails `npm run typecheck`.
- Keys are grouped by surface: `common.*`, `client.*`, `bot.*`.
- Use `{name}` placeholders for interpolated values, for example
  `t('bot.help.availableOther', { count: 3 })`. Placeholder names must be
  identical in every catalog; the i18n tests enforce this.
- Tests in `src/i18n/__tests__/` verify that every catalog is complete
  and non-empty, that missing translations are detected, that the
  English fallback works, and that `Accept-Language` parsing and the
  language-choice cookie behave as documented.

## Adding a message

1. Add the key with the English text to `src/i18n/catalogs/en.ts`.
2. Add the same key to every other catalog (the type check lists what
   is missing).
3. Use `t('your.key')` (client) or `createTranslator(locale)('your.key')`
   (bot) instead of a hard-coded string.
4. Run `npm run typecheck` and `npm test`.

## Adding a language

1. Create `src/i18n/catalogs/<locale>.ts` exporting a catalog typed as
   `Record<MessageKey, string>` with a translation for every key.
2. Register the catalog in the `catalogs` registry in
   `src/i18n/index.ts`. `SUPPORTED_LOCALES` is derived from that
   registry, so locale resolution, `?lang=` selection, and the
   completeness tests pick the new language up automatically.
3. Discord command descriptions are localized centrally at registration
   from the `bot.command.<name>.description` catalog keys, and option
   and subcommand descriptions from the
   `bot.command.<name>.option.<path>.description` keys (the path joins
   subcommand and option names with dots)
   (`commandDescriptionLocalizations` and
   `localizeCommandOptionDescriptions` in `src/i18n/index.ts`), and
   choice names from the
   `bot.command.<name>.option.<path>.choice.<value>.name` keys
   (`localizeCommandChoices`), so a new catalog is picked up
   automatically; the locale code must be one Discord supports.
4. Document the new language in the README feature list.
5. Run `npm run typecheck` and `npm test`.

## Migration status

The i18n foundation (catalogs, locale resolution, language choice,
tests) is in place. The client error page, `/help`, `/ping`, the
`/setup` command, the dashboard Setup page, the welcome message, the
`/logging` replies, the shared admin safety layer (rate limit,
permission, confirmation) and the contact form messages use the
catalogs. All 133 slash commands register German description
localizations from the catalogs, including all 289 subcommand and
option descriptions and all 107 choice names, every command answers
from the catalogs, and the web header has a visible English/German
language switcher (desktop and mobile) with navigation labels from the
catalogs (1854 keys per catalog). Discord button, select and modal
texts come from the catalogs as well, including the mention card, the
AFK event cards and the prefix help paginator (message-based surfaces
resolve the locale from the guild's preferred locale). The shared
client view partials use the catalogs too: the dashboard sidebar
(navigation labels, section headings and the profile menu, included by
168 dashboard templates) and the public footer (contact, link and
legal labels, included by 25 templates) render from the catalogs. The
dashboard categories, tags, groups, roles, favorites and comments
pages (18 list, create and edit templates, including placeholders,
empty states and delete confirmations) render from the catalogs too,
as do the bugs, companies, customer orders, customers, features and
feedbacks pages (another 18 list, create and edit templates,
including select options), so 63 of the 276 client EJS templates are
catalog-based. Remaining
hard-coded user-facing strings (for example most client views and
routers) and older German repository text (comments, docs, changelog,
templates, workflows) are migrated step by step: whenever a file is
touched, its user-facing strings move into the catalogs and its
repository text switches to English. New code must follow the standard
above immediately.

## Dynamic configuration standard

Anything that can reasonably be dynamic is dynamic; hard-coded values
need a reason (for example Discord API limits or protocol constants).

- Dynamic configuration comes from the database, not the environment:
  settings, languages, texts, and feature flags live in the `bot_setting`
  table (for example `defaultLocale`, `defaultPrefix`,
  `guildPrefixCacheTtlMs`, `ownerId`) or in per-guild database settings,
  are seeded with documented defaults, cached in memory, refreshed at
  runtime, and changeable without a redeploy. Environment variables are
  only for secrets and the database connection.
- Per-guild settings (language, prefix, welcome, anti-link, join role)
  live in the database and are changeable at runtime through `/setup`
  or the dashboard; both pathways share one validation/write path.
- Supported languages are derived from the catalog registry, message
  texts live in the catalogs, and feature toggles are settings, not
  constants.
- Secrets only come from the environment or a secret store, never from
  code, the database, or other unsafe sources.
- Remaining non-secret environment configuration elsewhere in the
  repository is inventoried and moved into the database step by step
  (inventoried in `docs/reference/configuration-inventory.md`); new settings must be database-backed from the start.
  Message catalogs are shipped as typed code catalogs and are also
  editable at runtime through the `i18nOverrides` bot setting: a JSON
  object `{ locale: { messageKey: text } }` in `bot_setting` overrides
  individual texts without a redeploy once the settings cache refreshes.
  Unknown locales/keys, empty or overlong texts, and overrides whose
  `{placeholder}` set differs from the shipped English template are
  ignored, so the shipped catalogs remain the safe fallback.
  Feature flags are likewise `bot_setting` rows and changeable at
  runtime.
