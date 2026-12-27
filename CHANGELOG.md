# Changelog

All notable changes to NodCord are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versioning follows [Semantic Versioning](https://semver.org/).
The release process is in [RELEASING.md](RELEASING.md).

## [Unreleased]

### Fixed

- Seed chain connected: `npm run prisma:seed` now runs the roles, users
  and bot-settings seeds in order through the seed entry in
  `prisma.config.ts`, the bot-settings seed is importable without running
  itself, and the seed files use an ESM direct-run guard instead of the
  CommonJS `require.main` check that cannot work in this ESM project.
  The unused legacy database variables (`PROD_DATABASE_URL`,
  `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`) are
  removed from `.env.example` and the documentation; code and CI read
  `DATABASE_URL` and `DATABASE_URL_TEST`. The dashboard documentation
  page and the wiki now name `DISCORD_BOT_TOKEN` and the
  `discordClientId` / `discordDevGuildId` database bot settings instead
  of the old environment names, and
  `docs/reference/canonical-addresses.md` records which address is
  canonical for the repository, demo, website, API and docs. SemVer:
  Patch.

### Added

- Discussions and Wiki automation: wiki pages are validated and
  published from `docs/wiki/` with a generated Changelog page, every
  published release gets one announcement discussion, and stale
  discussions are marked weekly. Stale wiki facts (licence, migrations,
  production domain `nodcord.uplytech.de`) corrected.

### Fixed

- Seed chain connected: `npm run prisma:seed` now runs the roles, users
  and bot-settings seeds in order through the seed entry in
  `prisma.config.ts`, the bot-settings seed is importable without running
  itself, and the seed files use an ESM direct-run guard instead of the
  CommonJS `require.main` check that cannot work in this ESM project.
  The unused legacy database variables (`PROD_DATABASE_URL`,
  `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`) are
  removed from `.env.example` and the documentation; code and CI read
  `DATABASE_URL` and `DATABASE_URL_TEST`. The dashboard documentation
  page and the wiki now name `DISCORD_BOT_TOKEN` and the
  `discordClientId` / `discordDevGuildId` database bot settings instead
  of the old environment names, and
  `docs/reference/canonical-addresses.md` records which address is
  canonical for the repository, demo, website, API and docs. SemVer:
  Patch.

### Added

- Ten Community commands (`/ascii`, `/achievements`, `/suggest`,
  `/compliment`, `/streak`, `/topic`, `/activity`, `/challenge`,
  `/roast`, `/story`) now answer from the English/German message
  catalogs (82 new keys per catalog, 740 to 822). English stays the
  default and fallback; catalog texts remain editable at runtime
  through the database overrides. SemVer: Patch.

- All Game, Developer and Other commands (`/connect-4`, `/fight`,
  `/guess-number`, `/hangman`, `/meme-war`, `/race`, `/rps`, `/ship`,
  `/tic-tac-toe`, `/trivia`, `/truth-or-dare`, `/word-chain`,
  `/would-you-rather`, `/api`, `/bot-banner`, `/broadcast`, `/database`,
  `/deploy`, `/eval`, `/logs`, `/membership`, `/permissions`, `/reload`,
  `/shard`, `/status`, `/system`, `/test`, `/uptime`, `/webhook`,
  `/button-builder`, `/buttons`, `/card-builder`, `/embeds`,
  `/modal-builder`, `/modals`) now answer from the English/German message
  catalogs, including game content, confirmation prompts, modal labels
  and card fields. English stays the default and fallback; catalog texts
  remain editable at runtime through the database overrides.

### Fixed

- Seed chain connected: `npm run prisma:seed` now runs the roles, users
  and bot-settings seeds in order through the seed entry in
  `prisma.config.ts`, the bot-settings seed is importable without running
  itself, and the seed files use an ESM direct-run guard instead of the
  CommonJS `require.main` check that cannot work in this ESM project.
  The unused legacy database variables (`PROD_DATABASE_URL`,
  `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`) are
  removed from `.env.example` and the documentation; code and CI read
  `DATABASE_URL` and `DATABASE_URL_TEST`. The dashboard documentation
  page and the wiki now name `DISCORD_BOT_TOKEN` and the
  `discordClientId` / `discordDevGuildId` database bot settings instead
  of the old environment names, and
  `docs/reference/canonical-addresses.md` records which address is
  canonical for the repository, demo, website, API and docs. SemVer:
  Patch.

### Added

- Discussions and Wiki automation: wiki pages are validated and
  published from `docs/wiki/` with a generated Changelog page, every
  published release gets one announcement discussion, and stale
  discussions are marked weekly. Stale wiki facts (licence, migrations,
  production domain `nodcord.uplytech.de`) corrected.

### Fixed

- Seed chain connected: `npm run prisma:seed` now runs the roles, users
  and bot-settings seeds in order through the seed entry in
  `prisma.config.ts`, the bot-settings seed is importable without running
  itself, and the seed files use an ESM direct-run guard instead of the
  CommonJS `require.main` check that cannot work in this ESM project.
  The unused legacy database variables (`PROD_DATABASE_URL`,
  `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`) are
  removed from `.env.example` and the documentation; code and CI read
  `DATABASE_URL` and `DATABASE_URL_TEST`. The dashboard documentation
  page and the wiki now name `DISCORD_BOT_TOKEN` and the
  `discordClientId` / `discordDevGuildId` database bot settings instead
  of the old environment names, and
  `docs/reference/canonical-addresses.md` records which address is
  canonical for the repository, demo, website, API and docs. SemVer:
  Patch.

### Added

- Ten Community commands (`/ascii`, `/achievements`, `/suggest`,
  `/compliment`, `/streak`, `/topic`, `/activity`, `/challenge`,
  `/roast`, `/story`) now answer from the English/German message
  catalogs (82 new keys per catalog, 740 to 822). English stays the
  default and fallback; catalog texts remain editable at runtime
  through the database overrides. SemVer: Patch.

- All Game, Developer and Other commands (`/connect-4`, `/fight`,
  `/guess-number`, `/hangman`, `/meme-war`, `/race`, `/rps`, `/ship`,
  `/tic-tac-toe`, `/trivia`, `/truth-or-dare`, `/word-chain`,
  `/would-you-rather`, `/api`, `/bot-banner`, `/broadcast`, `/database`,
  `/deploy`, `/eval`, `/logs`, `/membership`, `/permissions`, `/reload`,
  `/shard`, `/status`, `/system`, `/test`, `/uptime`, `/webhook`,
  `/button-builder`, `/buttons`, `/card-builder`, `/embeds`,
  `/modal-builder`, `/modals`) now answer from the English/German message
  catalogs, including game content, confirmation prompts, modal labels
  and card fields. English stays the default and fallback; catalog texts
  remain editable at runtime through the database overrides.

### Fixed

- `npm run dev` now builds the Tailwind stylesheet once before starting
  nodemon, so a fresh checkout no longer serves pages without the
  generated CSS. SemVer: Patch.

- Seed chain connected: `npm run prisma:seed` now runs the roles, users
  and bot-settings seeds in order through the seed entry in
  `prisma.config.ts`, the bot-settings seed is importable without running
  itself, and the seed files use an ESM direct-run guard instead of the
  CommonJS `require.main` check that cannot work in this ESM project.
  The unused legacy database variables (`PROD_DATABASE_URL`,
  `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`) are
  removed from `.env.example` and the documentation; code and CI read
  `DATABASE_URL` and `DATABASE_URL_TEST`. The dashboard documentation
  page and the wiki now name `DISCORD_BOT_TOKEN` and the
  `discordClientId` / `discordDevGuildId` database bot settings instead
  of the old environment names, and
  `docs/reference/canonical-addresses.md` records which address is
  canonical for the repository, demo, website, API and docs. SemVer:
  Patch.

### Added

- Discussions and Wiki automation: wiki pages are validated and
  published from `docs/wiki/` with a generated Changelog page, every
  published release gets one announcement discussion, and stale
  discussions are marked weekly. Stale wiki facts (licence, migrations,
  production domain `nodcord.uplytech.de`) corrected.

### Fixed

- Seed chain connected: `npm run prisma:seed` now runs the roles, users
  and bot-settings seeds in order through the seed entry in
  `prisma.config.ts`, the bot-settings seed is importable without running
  itself, and the seed files use an ESM direct-run guard instead of the
  CommonJS `require.main` check that cannot work in this ESM project.
  The unused legacy database variables (`PROD_DATABASE_URL`,
  `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`) are
  removed from `.env.example` and the documentation; code and CI read
  `DATABASE_URL` and `DATABASE_URL_TEST`. The dashboard documentation
  page and the wiki now name `DISCORD_BOT_TOKEN` and the
  `discordClientId` / `discordDevGuildId` database bot settings instead
  of the old environment names, and
  `docs/reference/canonical-addresses.md` records which address is
  canonical for the repository, demo, website, API and docs. SemVer:
  Patch.

### Added

- Guard check scripts wired in `package.json` (`check:i18n`,
  `check:emoji`, `check:links`, `check:version`,
  `release:weekly-plan`), weekly automatic release core
  (`.github/scripts/weekly-release.py`) and
  `docs/github-workflows/README.md` now lists every active workflow
  plus the prepared automation.

### Added

- Repository configuration completed: CODEOWNERS, SUPPORT.md, issue
  templates with default labels and contact links (security reports and
  questions are routed away from public issues), Dependabot labels and
  commit prefixes with a fixed weekly schedule, and release-note
  categories aligned with the existing labels.

### Fixed

- Connectivity fixes from the end-to-end inventory: documentation index
  (`docs/README.md`) links every document, PM2 shell scripts point at the
  real single-process entry point (`dist/src/server.js`) instead of
  non-existent files, `.env.example` lists `DATABASE_URL_TEST`, and the
  README describes the committed Prisma migrations, all three seed files
  and the BSD 3-Clause licence correctly.

### Changed

- Production domain corrected to `nodcord.uplytech.de`, including the
  `api.`, `stage.api.` and `docs.` subdomains in the OpenAPI
  specification, the API CORS origin allowlist, its test and the
  funding configuration. SemVer: Patch.
- General bot commands are bilingual now: `/bug`, `/calculate`,
  `/color`, `/convert`, `/define`, `/generator`, `/latest`, `/qr-code`,
  `/quote`, `/reminder`, `/report`, `/short-link`, `/snipe` and
  `/weather` answer from the en/de message catalogs (419 to 473 keys
  per locale), including the quote texts and the reminder DM. Every
  General command reply text is catalog-backed now. SemVer: Minor.
- Decorative emojis removed from the README, bot texts and titles,
  prefix commands and dashboard code comments: real graphics and icons
  stay in place (README banner SVG, branding assets, Bootstrap Icons in
  the dashboard, avatar/server thumbnails in bot cards), status is plain
  text and bars use block characters. Only functional Discord symbols
  (reactions for poll/giveaway/suggestions/votes, the counting
  confirmation reaction and the Connect Four board) remain; the
  allowlist is documented in CONTRIBUTING.md and comments/commit
  messages are guarded by `.github/scripts/check-emoji-guard.py`. SemVer: Patch.
- GitHub Pages demo rebuilt as a static mirror of the official web
  interface: design, layout, colours and structure now follow
  `src/client/views` (header, hero, feature cards, call to action,
  testimonials, FAQ, dashboard sidebar and overview, footer) instead of a
  generic landing page. All public views and every dashboard section are
  available as clearly labelled mock-data views with disabled forms, in
  English and German, with the project's own graphics. The command
  explorer now lists all 133 implemented slash commands from
  `docs/reference/bot-commands.md`. No backend, login, tokens or secrets
  are involved.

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

### Added

- Durable guild runtime state in the database (#171, #172): member
  stats/XP/levels/streaks/reputation, birthdays, marriages, quotes, mod
  notes, appeals, giveaways, music queues, reaction roles and
  auto-translate preferences are stored per guild in the `Prefix` row
  (`metadata.state`), short links, note/appeal counters, per-channel
  games and reminders in a global state row; everything is hydrated at
  bot startup and written through on change (debounced), and reminders
  are rescheduled at startup with overdue ones delivered immediately.
  Only marriage proposals, verify challenges, sniped messages and
  spam/raid windows stay ephemeral by design.

### Changed

- Bilingual bot replies, first batch (#171, #172): the shared command
  guards (guild-only, permission, owner) and the general info commands
  (`/membercount`, `/checkinvites`, `/time`, `/roleinfo`,
  `/channelinfo`, `/serverinfo`, `/userinfo`, `/stats`) now answer from
  the en/de message catalogs via the new `translatorForInteraction`
  helper (419 keys per locale); `/time` also formats with the matching
  locale tag. The remaining command reply texts follow in later
  batches.
- Language standard (#171): German comments, test names and log/error
  texts in `src/` converted to English, remaining German user-facing
  texts (dashboard overview/key pages, controls, maintenance pages,
  legal/maintenance/dashboard router errors, CSRF origin error) moved
  into the en/de message catalogs (353 keys per locale including the mail keys from #218), the release
  banner README, release process document and CHANGELOG converted
  to English (workflow step names follow via the browser route, the
  GitHub App has no workflows permission), and emoji removed from code
  comments. German lines in `src/` outside the catalogs drop from 266
  to 16 (German legal-page templates and a letter-range regex). The
  German privacy-notice sample in `docs/guides/translation-privacy.md`
  and historical commit subjects in the release notes stay as quoted
  user-facing/historical text.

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

### Changed

- Everything GitHub-specific is consolidated in the `.github` folder:
  discussion forms, issue forms instead of Markdown templates,
  repository AI instructions, a composite Node setup action, and the
  guard and release scripts moved to `.github/scripts/` with every
  reference in `package.json`, workflows and documentation updated.
  SemVer: Patch.

### Security

- CSRF middleware handlers are plain Express functions reading the token
  cookie/header by their literal names so CodeQL recognises the
  double-submit check instead of reporting a false positive (#169).
- CSP no longer allows `'unsafe-inline'` anywhere: style attributes were
  removed from all views (`style-src-attr 'none'`), dynamic badge colours
  use nonce `<style>` rules (#174).
- `pm2` floor raised to `^7.1.2` (#115).
- Roles come exclusively from the database, no longer from JWT claims;
  role revocation takes effect immediately, token refresh loads the role
  fresh and rejects deleted users (#108).
- Members read projects/organisations/groups/chats via the member tables
  instead of JSON fields; JSON members can no longer be set via the API
  (#107).
- Comments only on published blogs in the own tenant, replies only to
  approved comments (#107).
- Unknown body fields return 400 instead of being silently discarded
  (#107).
- Developer programme application opened to non-members (one application
  per user, approval by admins only) (#107).
- Feedback/tickets get an owner reference via `ownerUserId`/
  `User.discordId` (apply the schema change to the database before
  deploying) (#107).
- Products and approved comments stay fail-closed non-public (#107).
- API pipeline: rate limiters run before the CORS check (rejected
  origins and preflights are counted), 429 responses still carry
  `Access-Control-Allow-Origin` for allowed origins (#110, #91).
- `/system/ready` returns only `ok`/latency per dependency to anonymous
  clients, no internal error texts; `monitorLimiter` also applies to
  `/system/health` and `/system/ready` (#110).
- `/system/metrics` requires the `admin` role (#110).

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

- Static GitHub Pages demo under `pages/` with a landing page, an
  explorer of the 32 implemented slash commands and examples marked as
  mocks; deployed via the `.github/workflows/pages.yml` workflow.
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
- Generic API lists: `filter[field]=value` (repeated = IN),
  `sort`/`order` and `search`/`q` for all 27 CRUD resources, only via
  allowlists (`crudListFields`); unknown fields/values return 400, and
  the scope can never be widened (#39).
- Migration `20261225_translation_consent` for the `/translate` consent
  table; legacy language-code fallback (`zh-Hans` -> `zh` and so on) for
  older LibreTranslate servers (#132).
- Release automation: release workflow on `vX.Y.Z` tags (version check
  against `package.json`, typecheck/tests/build, npm package as a
  release artefact), generated release notes, PR template, release
  documentation, this changelog (#124).

- API key issuance for admins (`POST /api/v1/api-keys/issue`): keys in
  `<id>.<secret>` format, plaintext shown only once in the response, only
  a scrypt hash with pepper (`API_KEY_PEPPER`, fallback
  `SESSION_SECRET`) stored in the database; database keys are checked on
  the AI/AFK/logs routes (#39).

### Changed

- Version set to 1.0.0-beta.1 (package.json, package-lock, OpenAPI,
  roadmap); tag/release `v1.0.0-beta.1` follows by arrangement with the
  owner (#138).
- Contact form validates input (required fields, e-mail format, no line
  breaks in the subject) and sets `Reply-To` (#117).
- Prisma ORM migrated from 6 to 7: `@prisma/client`/`prisma` 7.10.1,
  MariaDB driver adapter for MySQL, `prisma.config.ts` instead of the
  datasource URL in the schema, `prisma-client` generator with output
  to `src/generated/prisma` (#57). Minimum Node version rises to
  20.19.0.

### Removed

- Removed the unused `@azure/msal-node` dependency including the uuid
  override; MSAL is not used anywhere in the code (#117).

## [0.4.7] - Baseline

- State before this changelog was introduced (package.json version
  0.4.7). Earlier changes can be traced via the Git history and the
  issues/PRs.
