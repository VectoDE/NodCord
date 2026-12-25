# Changelog

Alle nennenswerten Änderungen an NodCord werden hier dokumentiert.

Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
die Versionierung folgt [Semantic Versioning](https://semver.org/lang/de/).
Der Release-Ablauf steht in [RELEASING.md](RELEASING.md).

## [Unreleased]

### Fixed

- Template e-mails can be sent again (#218): the canonical templates now
  live in `src/assets/templates/emails/<locale>/<name>.html` with real
  English and German HTML for every template name used in code
  (registration verification, verification success, OAuth2 code, order
  confirmation, shipping, ticket created, update notification); subjects
  and plain-text bodies come from the en/de message catalogs (271 keys
  per locale), interpolated values are HTML-escaped, and missing or
  empty template files fail loudly instead of sending a blank mail. The
  12 empty, unreferenced files under the former singular
  `src/assets/template/emails/` were removed and the 9 empty code
  samples under `src/assets/template/codes/` were filled in. A
  regression test loads every template name in every locale.

### Changed

- Release notes and manifest for the complete 0.1.0-0.9.9 plus
  1.0.0-beta.1 chain are now in the repository under `docs/releases/`
  (90 English notes drafts, 91-row manifest with exact target commits;
  #195, PR #219). The 91 banner PNG files themselves are binary and
  still have to be added separately (#196); no release was created or
  changed by this documentation change.
- Documentation corrected to the current state: the README now states
  that the GitHub Pages demo is published, and the release-banner README
  describes the English titles and the retroactive commit-segment
  assignment of the 0.1.0-0.9.9 chain instead of the former German
  titles and planned scopes (#194, #196, #195).
- JWT signing algorithm moved from the `JWT_ALG` environment variable to
  the `jwtAlgorithm` database bot setting (#204): only `HS256`/`RS256`
  are accepted (anything else fails closed), verification allows exactly
  the configured algorithm, and signing options can no longer override
  the algorithm or issuer/audience. Operators who used `JWT_ALG=RS256`
  set the row to `"RS256"`; switching invalidates issued tokens. This
  completes the dynamic-configuration inventory; `.env.example` is down
  to 43 keys (secrets, database connection, startup values).
- Message catalog texts are editable at runtime via the `i18nOverrides`
  bot setting with shipped-catalog fallbacks, and all dashboard router
  error texts moved into the en/de catalogs (257 keys per locale);
  German lines in `src/` outside the catalogs drop from 521 to 266
  (#171, #172).
- Release banner titles and the generator milestone pill are now in English,
  matching the prepared release notes for the 0.1.0-0.9.9 plus
  1.0.0-beta.1 chain (#196, #195). The 91 banner PNG files themselves are
  not part of this change and still have to be added separately.

### Security

- CSRF middleware handlers are plain Express functions reading the token
  cookie/header by their literal names so CodeQL recognises the
  double-submit check instead of reporting a false positive (#169).
- CSP no longer allows `'unsafe-inline'` anywhere: style attributes were
  removed from all views (`style-src-attr 'none'`), dynamic badge colours
  use nonce `<style>` rules (#174).
- `pm2` floor raised to `^7.1.2` (#115).
- Rollen kommen ausschliesslich aus der Datenbank, nicht mehr aus JWT-Claims;
  Rollenentzug wirkt sofort, Token-Refresh laedt die Rolle frisch und lehnt
  geloeschte Nutzer ab (#108).
- Mitglieder lesen Projekte/Organisationen/Gruppen/Chats ueber die
  Member-Tabellen statt Json-Felder; Json-Mitglieder sind ueber die API nicht
  mehr setzbar (#107).
- Kommentare nur auf veroeffentlichte Blogs im eigenen Tenant, Antworten nur
  auf freigegebene Kommentare (#107).
- Unbekannte Body-Felder ergeben 400 statt still verworfen zu werden (#107).
- Developer-Program-Bewerbung fuer Nicht-Mitglieder geoeffnet (eine Bewerbung
  je Nutzer, Freischaltung nur Admins) (#107).
- Feedback/Tickets bekommen Besitzerbezug ueber `ownerUserId`/`User.discordId`
  (Schema-Aenderung vor Deploy auf die Datenbank anwenden) (#107).
- Produkte und freigegebene Kommentare bleiben fail-closed nicht oeffentlich
  (#107).
- API-Pipeline: Rate-Limiter laufen vor der CORS-Prüfung (abgelehnte Origins
  und Preflights werden gezählt), 429-Antworten tragen für erlaubte Origins
  weiterhin `Access-Control-Allow-Origin` (#110, #91).
- `/system/ready` gibt an anonyme Clients nur noch `ok`/Latenz je
  Abhängigkeit aus, keine internen Fehlertexte; `monitorLimiter` gilt auch
  für `/system/health` und `/system/ready` (#110).
- `/system/metrics` verlangt die Rolle `admin` (#110).

### Added

- `/logging` audit channel persisted per guild in the database as the
  shared `logChannelId` setup setting (same setting as `/setup` and the
  dashboard), with consumers for audit entries and moderation events and
  the `adminAuditChannelId` bot setting as global fallback; guild
  feature settings (automod toggles, welcome, counting, verification,
  raid protection) are database-backed as well, hydrated at startup and
  written through on change (#172, #171).
- Non-secret configuration moved from environment variables into the
  database (`bot_setting`): status/version labels, CloudNet
  node/service lists, SMTP/contact-mail configuration, Stripe redirect
  URLs, public Discord IDs, JWT claims/lifetimes and the LibreTranslate
  base URL, read at call time and changeable at runtime; only secrets
  and the database connection stay in the environment. Includes
  migration `20261227_dynamic_config_bot_settings`, seed defaults,
  tests, and the updated configuration inventory; `.env.example` drops
  from 80 to 44 keys. Operators copy previous environment values into
  the new rows once (empty ID/URL rows keep the previous behaviour;
  changing `jwtIssuer`/`jwtAudience` invalidates issued tokens) (#204).
- `/logging`, admin safety-layer and contact-form texts moved into the
  en/de message catalogs (215 keys per catalog); German comments in the
  CRUD policy/factory, the translation service and configuration files
  converted to English (#171).

- Statische GitHub-Pages-Demo unter `pages/` mit Landingpage, Explorer der
  32 implementierten Slash-Commands und als Mock gekennzeichneten Beispielen;
  Deployment über den Workflow `.github/workflows/pages.yml`.
- German description localizations for all 133 slash commands from the
  message catalogs (`bot.command.<name>.description`, en/de), applied
  centrally at command registration; visible English/German language
  switcher in the web header (desktop and mobile) with the navigation
  labels from the catalogs (#171).
- Non-secret AI and SMS configuration moved from environment variables
  into the database (`bot_setting` keys `aiProvider`/`aiModel`/
  `aiEndpoint`/`aiTimeoutMs` and `smsProvider`/`smsBaseUrl`/`smsFrom`/
  `smsMaxRetries`/`smsRetryDelayMs`/`smsRateLimitMs`), read at call time
  and changeable at runtime; only the API keys/secrets stay in the
  environment. Includes migration, seed defaults, tests, and the
  configuration inventory in `docs/reference/configuration-inventory.md`
  (#204, #171).
- Node.js 24.22.1 as the runtime (instead of 20.19.0) and Stylelint 18
  with stylelint-config-standard 41; deployment must run the same Node
  version (#191).
- Components V2 for all bot messages (send helpers with Discord limit
  validation, including the commands from #170 batches 1 and 2 and the
  dangerous/administrative commands) plus the `/setup` command and
  dashboard Setup page on one shared, bilingual (en/de) settings source
  (#172). `/embed-builder` is now `/card-builder`. Three deliberate
  plain-text relay exceptions remain documented in #172.
- Bilingual i18n foundation (English default, German user-facing text,
  prepared for more languages): typed message catalogs, locale
  resolution (`?lang=`, cookie, `Accept-Language`, database
  `defaultLocale` bot setting), English fallback; client error page,
  `/help`, `/ping`, `/setup`, dashboard Setup, and the welcome message
  use the catalogs (#171). Database bot-setting defaults now also cover
  `defaultLocale`, `defaultPrefix`, and `guildPrefixCacheTtlMs`.
- Implemented the dangerous/administrative bot commands in full (#170):
  `/eval`, `/deploy`, `/database`, `/api`, `/broadcast`, `/logs`, `/reload`,
  `/webhook`, `/membership`, `/nuke`, `/backup`, `/logging`; all 100 planned
  commands from #170 are now implemented (132 registered, 0 planned).
  Shared safety layer (`adminGuard.service.ts`): fail-closed owner/admin
  checks, confirmation for destructive actions, rate limits, secret
  redaction, audit logging; `/eval`, raw database queries and restart are
  gated by database bot settings (`evalEnabled`, `databaseQueryEnabled`,
  `deployRestartEnabled`) and off by default. `/impersonate` is restricted
  to guild admins and audit-logged.
- Bot command configuration is dynamic via the database instead of
  hardcoded or env-based (#203): new `bot_setting` table with migration and
  seed defaults for owner ID, API base URLs/language, XP/reputation tuning,
  verify TTL, admin confirmation timeout, audit buffer limit, default
  welcome message and feature gates; refreshed at runtime. Environment
  variables remain only for secrets and the database connection.
- Implemented 49 previously planned bot commands (first batch for #170,
  including `/calculate`, `/poll`, `/ticket`, `/rps`, and owner-only
  `/system`); 81 registered commands in total. Overview and notes in
  `docs/reference/bot-commands.md`.
- Implemented another 43 planned bot commands (second batch for #170, all
  non-dangerous ones: including `/levels`, `/giveaway`, `/counting`,
  `/connect-4`, `/weather`, `/automod` with filters, `/welcome`, `/verify`,
  `/reaction-role`); 124 registered commands in total. The 8 dangerous
  commands (`/eval`, `/deploy`, `/database`, `/nuke`, `/broadcast`,
  `/reload`, `/webhook`, `/backup`) remain for a separate,
  security-reviewed batch. Batch 2 state is in memory like `/reminder`
  (reset on bot restart); details in `docs/reference/bot-commands.md`.
- Generische API-Listen: `filter[field]=value` (mehrfach = IN),
  `sort`/`order` und `search`/`q` fuer alle 27 CRUD-Ressourcen, nur
  ueber Allowlisten (`crudListFields`), unbekannte Felder/Werte
  ergeben 400, der Scope kann nie erweitert werden (#39).
- Migration `20261225_translation_consent` fuer die
  Einwilligungstabelle von `/translate`; Legacy-Sprachcode-Fallback
  (`zh-Hans` -> `zh` usw.) fuer aeltere LibreTranslate-Server (#132).
- Release-Automatisierung: Release-Workflow bei Tags `vX.Y.Z`
  (Version-Prüfung gegen `package.json`, Typecheck/Tests/Build, npm-Paket als
  Release-Artefakt), generierte Release Notes, PR-Template, Releases-Doku,
  dieses Changelog (#124).

- API key issuance for admins (`POST /api/v1/api-keys/issue`): keys in
  `<id>.<secret>` format, plaintext shown only once in the response, only
  a scrypt hash with pepper (`API_KEY_PEPPER`, fallback
  `SESSION_SECRET`) stored in the database; database keys are checked on
  the AI/AFK/logs routes (#39).

### Changed

- Version auf 1.0.0-beta.1 gesetzt (package.json, package-lock,
  OpenAPI, Roadmap); Tag/Release `v1.0.0-beta.1` folgt nach Absprache
  des Inhabers (#138).
- Kontaktformular validiert Eingaben (Pflichtfelder, E-Mail-Format,
  keine Zeilenumbrueche im Betreff) und setzt `Reply-To` (#117).
- Prisma ORM 6 auf 7 migriert: `@prisma/client`/`prisma` 7.10.1,
  MariaDB-Driver-Adapter für MySQL, `prisma.config.ts` statt
  Datasource-URL im Schema, Generator `prisma-client` mit Ausgabe nach
  `src/generated/prisma` (#57). Node-Mindestversion steigt auf 20.19.0.

### Removed

- Ungenutzte Abhaengigkeit `@azure/msal-node` samt uuid-Override
  entfernt; MSAL wird im Code nirgends verwendet (#117).

## [0.4.7] - Basislinie

- Stand vor Einführung dieses Changelogs (package.json-Version 0.4.7).
  Frühere Änderungen sind über die Git-Historie und die Issues/PRs
  nachvollziehbar.
