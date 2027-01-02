# Changelog

All notable changes to NodCord are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versioning follows [Semantic Versioning](https://semver.org/).
The release process is in [RELEASING.md](RELEASING.md).

Versions 0.1.0 to 0.9.9 and 1.0.0-beta.1 form a gap-free chain over
contiguous segments of the real git history and were published
retroactively on 2026-12-25, except 0.4.7, which was already live
since 2026-12-17. The date in each version heading is the
target-commit date of its segment; the linked release notes list
every included commit with its real title. Changes merged after the
1.0.0-beta.1 target commit are collected under [Unreleased].

## [Unreleased]

### Fixed

- The scheduled weekly release workflow no longer fails before it can
  plan: the release plan script accepts the `--json` flag the workflow
  passes, and the annotation gate accepts the `--repo` and `--run-id`
  arguments its caller workflows pass and now checks every repeated
  `--needs-result` instead of only the last one, so a failed job cannot
  hide behind a skipped one. The reusable publish workflow again
  contains the documented verify, install, typecheck, lint, test,
  build, tarball, checksum and publish steps with a token instead of
  referencing an unset tarball variable. SemVer: Patch.
- The release notes of the published version chain no longer carry
  pre-publication wording: the draft status line and the
  pre-publication checklist were removed from the 90 affected notes
  files, and the release-chain documentation now describes the
  published state. No tag, target commit, banner or included-commit
  list changed. SemVer: Patch.
- Discord attachment downloads (guild backup restore and bot banner
  upload) now validate the attachment URL against the Discord CDN hosts
  over HTTPS before the server fetches it, so a forged interaction
  payload cannot turn the download into a request to internal or
  arbitrary external addresses. The downloaded backup and banner bodies
  are additionally size-capped after download. SemVer: Patch.
- Delete confirmations on the API key and beta key dashboard pages no
  longer embed the translated message as an inline JSON string inside the
  form handler attribute, where its quotes terminated the attribute. The
  message now travels in an escaped data attribute and is read back via
  the dataset. The CORS middleware resets the state of global or sticky
  origin regular expressions before and after each check, so repeated
  requests cannot alternate between allow and deny, and its remaining
  non-English configuration error and comments are English now.
  SemVer: Patch.
- Dependency scanner findings were reconciled against the installed
  lockfile tree: the unused `googleapis` and `quickchart-js` dependencies
  (and their transitive `node-fetch`/`whatwg-url`/`tr46`/`punycode` chains)
  are removed, `follow-redirects` is pinned to the already-resolved fixed
  1.16.3 via `overrides`, and the advisory record now documents why the
  reported voice/`ffmpeg` chain and the older `ws`/`uuid` versions are not
  present in the installed tree. SemVer: Patch.
- Profile picture uploads are authenticated and ownership-checked before
  any file is written, limited to image types up to 5 MB, and stored under
  a sanitised, unguessable filename. Shared upload filenames now use
  cryptographic randomness instead of the upload time plus `Math.random()`,
  and custom filename generators can no longer escape the upload directory.
  The read-only database query validator also rejects `LOAD_FILE`, `INTO`,
  locking reads and lock functions. The fabricated PM2 latency metric was
  removed; published metrics are measured values only. SemVer: Patch.

- Security hardening from the code-analysis triage: the payment-method
  label on the profile settings page is inserted as text instead of
  HTML, correlation IDs come from cryptographic randomness and
  client-supplied IDs with whitespace or control characters are
  replaced instead of reaching the logs, reminder IDs use random UUIDs,
  the QR cache key uses SHA-256 instead of SHA-1, and the shared
  random helpers (number and array utilities, command pick, giveaway
  winner draw) default to a cryptographically secure generator while
  still accepting an injected generator for tests. SemVer: Patch.
- More code-analysis hardening: the maintenance countdown writes its
  text with `textContent` instead of `innerHTML`, the log inspection
  command only opens a regular, non-symlink `combined-*.log` file
  directly inside the log directory, and writing a QR code PNG refuses
  output paths outside the working directory or without a `.png`
  extension. SemVer: Patch.

### Added

- Six more dashboard CRUD areas are bilingual now: the bugs,
  companies, customer orders, customers, features and feedbacks pages
  (18 templates: list, create and edit each) render every label from
  the English/German message catalogs instead of hard-coded English
  text, including page titles, table headings, form labels, select
  options, placeholders, empty states and the delete confirmation
  prompts, and the page language follows the selected locale. Their
  dashboard sidebar include path pointed one directory level too
  shallow and is corrected, so the pages render the sidebar instead
  of failing to resolve the partial. Existing dashboard UI keys are
  reused where the label already existed (84 new keys per catalog,
  1770 to 1854). 63 of the 276 client EJS templates are catalog-based
  now; the rest follow step by step. English stays the default and
  fallback, and catalog texts remain editable at runtime through the
  database overrides. SemVer: Patch.

- Six dashboard CRUD areas are bilingual now: the categories, tags,
  groups, roles, favorites and comments pages (18 templates: list,
  create and edit each) render every label from the English/German
  message catalogs instead of hard-coded English text, including page
  titles, table headings, form labels, placeholders, empty states and
  the delete confirmation prompts, and the page language follows the
  selected locale. Their dashboard sidebar include path pointed one
  directory level too shallow and is corrected, so the pages render
  the sidebar instead of failing to resolve the partial. Existing
  dashboard resource, navigation and UI keys are reused where the
  label already existed (61 new keys per catalog,
  1709 to 1770). 45 of the 276 client EJS templates are catalog-based
  now; the rest follow step by step. English stays the default and
  fallback, and catalog texts remain editable at runtime through the
  database overrides. SemVer: Patch.

- Automatic weekly versioning: `weekly-release.yml` derives the next
  semantic version from the Conventional Commits since the last
  release tag (breaking -> major, or minor before 1.0; `feat` ->
  minor; fixes -> patch; an active pre-release line continues as the
  next pre-release), prepares package version, changelog, English
  release notes and the version banner, tags and publishes through
  the shared reusable `_release-publish.yml`. Weeks without
  release-worthy changes create no release. The planning logic in
  `scripts/weekly-release.py` is covered by unit tests in
  `scripts/tests/`, and `RELEASING.md` documents the rules.

- The shared client view partials are bilingual now: the dashboard
  sidebar (all 58 navigation labels, the 9 section headings, the logo
  alt text and the profile menu; included by 168 dashboard templates)
  and the public footer (contact, social, link and legal labels;
  included by 25 templates) render from the English/German message
  catalogs instead of hard-coded English text, reusing the existing
  dashboard resource and navigation keys where the label already
  existed (56 new keys per catalog, 1653 to 1709). German comments in
  both partials switched to English. 27 of the 276 client EJS
  templates are catalog-based now; the rest follow step by step.
  English stays the default and fallback, and catalog texts remain
  editable at runtime through the database overrides. SemVer: Patch.

- Slash command choice names are bilingual now: all 107 choices across
  10 commands (language lists, units, permissions, game picks and more)
  have English/German catalog entries
  (`bot.command.<name>.option.<path>.choice.<value>.name`) and are
  registered with Discord as `name_localizations`, applied centrally at
  command registration like the descriptions. The last hard-coded
  Discord view texts moved into the catalogs too: the mention card and
  its buttons, the AFK event cards and the prefix help card with its
  paginator buttons (28 new keys; message-based surfaces use the
  guild's preferred locale), so no button, select or modal label in the
  bot sources is hard-coded any more (135 new keys per catalog, 1518 to
  1653). English stays the default and fallback, and catalog texts
  remain editable at runtime through the database overrides. SemVer:
  Patch.

- Slash command option and subcommand descriptions are bilingual now:
  all 289 descriptions (105 subcommands and 184 options across the 133
  commands) have English/German catalog entries
  (`bot.command.<name>.option.<path>.description`, 289 new keys per
  catalog, 1229 to 1518) and are registered with Discord as
  `description_localizations`, applied centrally at command
  registration like the command descriptions. German Discord clients
  now see German option help instead of English. English stays the
  default and fallback, and catalog texts remain editable at runtime
  through the database overrides. SemVer: Patch.

- The remaining ten Community commands (`/emoji`, `/auto-translate`,
  `/counting`, `/poll`, `/marry`, `/impersonate`, `/giveaway`, `/ai`,
  `/afk`, `/translate`) now answer from the English/German message
  catalogs, including the /translate consent notice and buttons, the
  impersonate audit reason and the marry service errors (83 new keys per
  catalog, 1139 to 1222). Every Community command is bilingual now;
  English stays the default and fallback, and catalog texts remain
  editable at runtime through the database overrides. SemVer: Patch.

- Eleven more Community commands (`/feedback`, `/badges`, `/levels`,
  `/avatar`, `/profile`, `/quiz`, `/quote-wall`, `/translate-consent`,
  `/reputation`, `/music`, `/birthday`) now answer from the
  English/German message catalogs, including badge labels, leaderboard
  and profile fields and the reputation cooldown/self errors (64 new
  keys per catalog, 1075 to 1139). English stays the default and
  fallback; catalog texts remain editable at runtime through the
  database overrides. SemVer: Patch.

- The remaining twelve Moderation commands (`/mod-ai`, `/mute`, `/note`,
  `/nuke`, `/reaction-role`, `/role-give`, `/steal-sticker`, `/ticket`,
  `/timeout`, `/verify`, `/warn`, `/welcome`) now answer from the
  English/German message catalogs, including the mod risk-check reason
  labels and the nuke confirmation (86 new keys per catalog, 989 to
  1075). Every Moderation command is bilingual now; English stays the
  default and fallback, and catalog texts remain editable at runtime
  through the database overrides. SemVer: Patch.

- Ten more Moderation commands (`/appeal`, `/autoresponder`, `/backup`,
  `/ban`, `/ban-word`, `/channel`, `/addemoji`, `/joinrole`, `/kick`,
  `/logging`) now answer from the English/German message catalogs,
  including appeal statuses, backup validation errors and the restore
  confirmation (79 new keys per catalog, 910 to 989). English stays the
  default and fallback; catalog texts remain editable at runtime through
  the database overrides. SemVer: Patch.

- Ten more Moderation commands (`/raid-protect`, `/history`,
  `/permission`, `/suspicious`, `/audit`, `/automod`, `/case`,
  `/nickname`, `/purge`, `/deafen`) now answer from the English/German
  message catalogs, including risk-flag texts and filter labels (62 new
  keys per catalog, 848 to 910). English stays the default and fallback;
  catalog texts remain editable at runtime through the database
  overrides. SemVer: Patch.

- Ten Moderation commands (`/anti-alt`, `/anti-attachment`,
  `/anti-caps`, `/anti-invite`, `/anti-link`, `/anti-mass-mention`,
  `/anti-spam`, `/anti-token`, `/lock`, `/slowmode-enable`) now answer
  from the English/German message catalogs (26 new keys per catalog, 822
  to 848). English stays the default and fallback; catalog texts remain
  editable at runtime through the database overrides. SemVer: Patch.

- Ten Community commands (`/ascii`, `/achievements`, `/suggest`,
  `/compliment`, `/streak`, `/topic`, `/activity`, `/challenge`,
  `/roast`, `/story`) now answer from the English/German message
  catalogs (82 new keys per catalog, 740 to 822). English stays the
  default and fallback; catalog texts remain editable at runtime through
  the database overrides. SemVer: Patch.

- All Game, Developer and Other commands (`/connect-4`, `/fight`,
  `/guess-number`, `/hangman`, `/meme-war`, `/race`, `/rps`, `/ship`,
  `/tic-tac-toe`, `/trivia`, `/truth-or-dare`, `/word-chain`,
  `/would-you-rather`, `/api`, `/bot-banner`, `/broadcast`, `/database`,
  `/deploy`, `/eval`, `/logs`, `/membership`, `/permissions`, `/reload`,
  `/shard`, `/status`, `/system`, `/test`, `/uptime`, `/webhook`,
  `/button-builder`, `/buttons`, `/card-builder`, `/embeds`,
  `/modal-builder`, `/modals`) now answer from the English/German
  message catalogs, including game content, confirmation prompts, modal
  labels and card fields. English stays the default and fallback;
  catalog texts remain editable at runtime through the database
  overrides.

- Discussions and Wiki automation: wiki pages are validated and
  published from `docs/wiki/` with a generated Changelog page, every
  published release gets one announcement discussion, and stale
  discussions are marked weekly. Stale wiki facts (licence, migrations,
  production domain `nodcord.uplytech.de`) corrected.

- Guard check scripts wired in `package.json` (`check:i18n`,
  `check:emoji`, `check:links`, `check:version`, `release:weekly-plan`),
  weekly automatic release core (`.github/scripts/weekly-release.py`) and
  `docs/github-workflows/README.md` now lists every active workflow plus
  the prepared automation.

- Repository configuration completed: CODEOWNERS, SUPPORT.md, issue
  templates with default labels and contact links (security reports and
  questions are routed away from public issues), Dependabot labels and
  commit prefixes with a fixed weekly schedule, and release-note
  categories aligned with the existing labels.

- Durable guild runtime state in the database: member
  stats/XP/levels/streaks/reputation, birthdays, marriages, quotes, mod
  notes, appeals, giveaways, music queues, reaction roles and
  auto-translate preferences are stored per guild in the `Prefix` row
  (`metadata.state`), short links, note/appeal counters, per-channel
  games and reminders in a global state row; everything is hydrated at
  bot startup and written through on change (debounced), and reminders
  are rescheduled at startup with overdue ones delivered immediately.
  Only marriage proposals, verify challenges, sniped messages and
  spam/raid windows stay ephemeral by design.

- Release chain published: all 91 releases of the 0.1.0 to 0.9.9 plus
  1.0.0-beta.1 chain are live with banner and notes, v0.9.9 is the
  latest stable release and v1.0.0-beta.1 is a pre-release. The notes,
  the 91-row manifest with exact target commits and the banner PNG files
  are in the repository under `docs/releases/`, including the v0.4.7
  notes brought to the same standard; a manually triggered workflow
  creates and verifies the chain from the manifest.

### Changed

- Decorative emojis stay out of the repository, enforced on the whole
  tracked tree instead of only on new diffs: the emoji guard
  (`.github/scripts/check-emoji-guard.py`, `npm run check:emoji`) scans
  every tracked text file against a per-file, per-character allowlist
  of functional Discord symbols (poll, giveaway, suggestion and game
  vote reactions, the counting confirmation reaction, the Connect Four
  board and the catalog texts naming them), never allows emojis in
  comment lines, and keeps checking commit messages; a Jest guard test
  runs the same tree scan in CI. An invisible zero-width joiner was
  removed from a dashboard router comment. Real graphics stay in place:
  the README banner and branding assets, Bootstrap Icons in the
  dashboard views and avatar/server thumbnails in bot cards. SemVer:
  Patch.
- Tracker numbers are removed from code comments, texts in code files,
  documentation and the README, guarded by
  `.github/scripts/check-issue-references.py` (`npm run check:issue-refs`) and
  its test; references stay allowed in issues, pull request
  descriptions, commit messages, the changelog and release notes. The
  README badge row is complete and uniform. SemVer: Patch.

- Token cookie flags and the /translate consent retention period are
  database bot settings now (`cookieDomain`, `cookieSecure`,
  `translationConsentRetentionDays`), read at call time and changeable
  at runtime; `COOKIE_DOMAIN`, `COOKIE_SECURE` and
  `TRANSLATION_CONSENT_RETENTION_DAYS` are no longer read from the
  environment (`.env.example` 40 to 38 keys). `cookieSecure` is
  tri-state: `null` keeps the automatic default (Secure in production).
  Operators copy previous environment values into the rows once
  (migration `20261229_cookie_consent_bot_settings`). SemVer: Minor.

- Production domain corrected to `nodcord.uplytech.de`, including the
  `api.`, `stage.api.` and `docs.` subdomains in the OpenAPI
  specification, the API CORS origin allowlist, its test and the funding
  configuration. SemVer: Patch.

- General bot commands are bilingual now: `/bug`, `/calculate`,
  `/color`, `/convert`, `/define`, `/generator`, `/latest`, `/qr-code`,
  `/quote`, `/reminder`, `/report`, `/short-link`, `/snipe` and
  `/weather` answer from the en/de message catalogs (419 to 473 keys per
  locale), including the quote texts and the reminder DM. Every General
  command reply text is catalog-backed now. SemVer: Minor.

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
  testimonials, FAQ, dashboard sidebar and overview, footer) instead of
  a generic landing page. All public views and every dashboard section
  are available as clearly labelled mock-data views with disabled forms,
  in English and German, with the project's own graphics. The command
  explorer now lists all 133 implemented slash commands from
  `docs/reference/bot-commands.md`. No backend, login, tokens or secrets
  are involved.

- Bilingual bot replies, first batch: the shared command guards
  (guild-only, permission, owner) and the general info commands
  (`/membercount`, `/checkinvites`, `/time`, `/roleinfo`,
  `/channelinfo`, `/serverinfo`, `/userinfo`, `/stats`) now answer from
  the en/de message catalogs via the new `translatorForInteraction`
  helper (419 keys per locale); `/time` also formats with the matching
  locale tag. The remaining command reply texts follow in later batches.

- Language standard: German comments, test names and log/error texts in
  `src/` converted to English, remaining German user-facing texts
  (dashboard overview/key pages, controls, maintenance pages,
  legal/maintenance/dashboard router errors, CSRF origin error) moved
  into the en/de message catalogs (353 keys per locale including the
  mail keys), the release banner README and CHANGELOG converted to
  English, and emoji removed from code comments. German lines in `src/`
  outside the catalogs drop from 266 to 16 (German legal-page templates
  and a letter-range regex). The German privacy-notice sample in
  `docs/guides/translation-privacy.md` and historical commit subjects in
  the release notes stay as quoted user-facing/historical text.

- JWT signing algorithm moved from the `JWT_ALG` environment variable to
  the `jwtAlgorithm` database bot setting: only `HS256`/`RS256` are
  accepted (anything else fails closed), verification allows exactly the
  configured algorithm, and signing options can no longer override the
  algorithm or issuer/audience. Operators who used `JWT_ALG=RS256` set
  the row to `"RS256"`; switching invalidates issued tokens. This
  completes the dynamic-configuration inventory; `.env.example` is down
  to 43 keys (secrets, database connection, startup values).

- Message catalog texts are editable at runtime via the `i18nOverrides`
  bot setting with shipped-catalog fallbacks, and all dashboard router
  error texts moved into the en/de catalogs (257 keys per locale);
  German lines in `src/` outside the catalogs drop from 521 to 266.

- Dependency updates: stripe 19.3.0 to 23.4.0 (with the Stripe API
  version adapted), googleapis 178.1.1 to 191.0.0, @sentry/node 10.78.0
  to 11.29.0, @sentry/cli 3.8.3 to 4.9.0, connect-redis 9.0.0 to 11.0.0,
  jest-extended 6.0.0 to 7.0.0, @types/eslint-plugin-security 3.0.0 to
  4.2.1, the npm minor/patch group with 3 updates and the GitHub Actions
  group with 4 updates.

### Fixed

- `npm run dev` now builds the Tailwind stylesheet once before starting
  nodemon, so a fresh checkout no longer serves pages without the
  generated CSS. SemVer: Patch.

- Seed chain connected: `npm run prisma:seed` now runs the roles, users
  and bot-settings seeds in order through the seed entry in
  `prisma.config.ts`, the bot-settings seed is importable without
  running itself, and the seed files use an ESM direct-run guard instead
  of the CommonJS `require.main` check that cannot work in this ESM
  project. The unused legacy database variables (`PROD_DATABASE_URL`,
  `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`) are
  removed from `.env.example` and the documentation; code and CI read
  `DATABASE_URL` and `DATABASE_URL_TEST`. The dashboard documentation
  page and the wiki now name `DISCORD_BOT_TOKEN` and the
  `discordClientId` / `discordDevGuildId` database bot settings instead
  of the old environment names, and
  `docs/reference/canonical-addresses.md` records which address is
  canonical for the repository, demo, website, API and docs. SemVer:
  Patch.

- Connectivity fixes from the end-to-end inventory: documentation index
  (`docs/README.md`) links every document, PM2 shell scripts point at
  the real single-process entry point (`dist/src/server.js`) instead of
  non-existent files, `.env.example` lists `DATABASE_URL_TEST`, and the
  README describes the committed Prisma migrations, all three seed files
  and the BSD 3-Clause licence correctly.

- Template e-mails can be sent again: the canonical templates now live
  in `src/assets/templates/emails/<locale>/<name>.html` with real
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

### Security

- Generated beta keys now come from `crypto.randomBytes` (128 bits,
  `BETA-` plus 32 uppercase hex characters) instead of an 8-character
  `Math.random()` segment, so beta access keys are unpredictable.
  Existing keys keep working. SemVer: Patch.

- Member-targeting moderation commands are guarded end to end: `/ban`,
  `/kick`, `/timeout`, `/warn` and `/purge` ask for an explicit
  Components V2 confirmation naming the target and the consequence
  (English/German, 7 new catalog keys per catalog, 1222 to 1229),
  cancel and timeout change nothing, and `/ban`, `/kick`, `/timeout`,
  `/warn`, `/mute`, `/deafen` and `/nickname` refuse self-targeting,
  the bot, the guild owner and members at or above the actor's or the
  bot's highest role. Executed and failed actions are audit-logged
  with actor, target and reason, direct messages are sent only after
  a successful action, `/purge` reports the actual deleted count, and
  the per-minute limits are the database bot settings
  `moderationActionsPerMinute` (default 10) and
  `purgeActionsPerMinute` (default 3). SemVer: Minor.

- CSRF middleware handlers are plain Express functions reading the token
  cookie/header by their literal names so CodeQL recognises the
  double-submit check instead of reporting a false positive.

- CSP no longer allows `'unsafe-inline'` anywhere: style attributes were
  removed from all views (`style-src-attr 'none'`), dynamic badge
  colours use nonce `<style>` rules.

- `pm2` floor raised to `^7.1.2`.

## [1.0.0-beta.1] - 2026-12-25

- First beta: retroactive milestone, 10 commits in this segment (target
  `8f61877`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v1.0.0-beta.1).

### Added

- Components V2 for all bot messages (send helpers with Discord limit
  validation, including the commands from the first two command batches
  and the dangerous/administrative commands) plus the `/setup` command
  and dashboard Setup page on one shared, bilingual (en/de) settings
  source. `/embed-builder` is now `/card-builder`. Three deliberate
  plain-text relay exceptions remain documented with the command
  inventory.

- Bilingual i18n foundation (English default, German user-facing text,
  prepared for more languages): typed message catalogs, locale
  resolution (`?lang=`, cookie, `Accept-Language`, database
  `defaultLocale` bot setting), English fallback; client error page,
  `/help`, `/ping`, `/setup`, dashboard Setup, and the welcome message
  use the catalogs. Database bot-setting defaults now also cover
  `defaultLocale`, `defaultPrefix`, and `guildPrefixCacheTtlMs`.

- German description localizations for all 133 slash commands from the
  message catalogs (`bot.command.<name>.description`, en/de), applied
  centrally at command registration; visible English/German language
  switcher in the web header (desktop and mobile) with the navigation
  labels from the catalogs.

- Non-secret AI and SMS configuration moved from environment variables
  into the database (`bot_setting` keys `aiProvider`/`aiModel`/
  `aiEndpoint`/`aiTimeoutMs` and `smsProvider`/`smsBaseUrl`/`smsFrom`/
  `smsMaxRetries`/`smsRetryDelayMs`/`smsRateLimitMs`), read at call time
  and changeable at runtime; only the API keys/secrets stay in the
  environment. Includes migration, seed defaults, tests, and the
  configuration inventory in
  `docs/reference/configuration-inventory.md`.

- Static GitHub Pages demo under `pages/` with a landing page, an
  explorer of the 32 implemented slash commands and examples marked as
  mocks; deployed via the `.github/workflows/pages.yml` workflow.

- `/logging` audit channel persisted per guild in the database as the
  shared `logChannelId` setup setting (same setting as `/setup` and the
  dashboard), with consumers for audit entries and moderation events and
  the `adminAuditChannelId` bot setting as global fallback; guild
  feature settings (automod toggles, welcome, counting, verification,
  raid protection) are database-backed as well, hydrated at startup and
  written through on change.

- Non-secret configuration moved from environment variables into the
  database (`bot_setting`): status/version labels, CloudNet node/service
  lists, SMTP/contact-mail configuration, Stripe redirect URLs, public
  Discord IDs, JWT claims/lifetimes and the LibreTranslate base URL,
  read at call time and changeable at runtime; only secrets and the
  database connection stay in the environment. Includes migration
  `20261227_dynamic_config_bot_settings`, seed defaults, tests, and the
  updated configuration inventory; `.env.example` drops from 80 to 44
  keys. Operators copy previous environment values into the new rows
  once (empty ID/URL rows keep the previous behaviour; changing
  `jwtIssuer`/`jwtAudience` invalidates issued tokens).

- `/logging`, admin safety-layer and contact-form texts moved into the
  en/de message catalogs (215 keys per catalog); German comments in the
  CRUD policy/factory, the translation service and configuration files
  converted to English.

### Changed

- Release banner titles and the generator milestone pill are now in
  English, matching the prepared release notes for the 0.1.0-0.9.9 plus
  1.0.0-beta.1 chain.

## [0.9.9] - 2026-12-25

- Stylelint 18, stylelint-config-standard 41 and Node 24.22.1:
  retroactive milestone, 1 commit in this segment (target `608dc18`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.9).

### Changed

- Node.js 24.22.1 as the runtime (instead of 20.19.0) and Stylelint 18
  with stylelint-config-standard 41; deployment must run the same Node
  version.

## [0.9.8] - 2026-12-25

- Bump eslint to 10.17.0 and remove eslint-plugin-import: retroactive
  milestone, 1 commit in this segment (target `af8afef`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.8).

## [0.9.7] - 2026-12-25

- Bump the npm-minor-patch group with 10 updates: retroactive milestone,
  1 commit in this segment (target `a52888e`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.7).

## [0.9.6] - 2026-12-25

- Issue database-backed API keys and wire the key store: retroactive
  milestone, 1 commit in this segment (target `366a45a`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.6).

### Added

- API key issuance for admins (`POST /api/v1/api-keys/issue`): keys in
  `<id>.<secret>` format, plaintext shown only once in the response,
  only a scrypt hash with pepper (`API_KEY_PEPPER`, fallback
  `SESSION_SECRET`) stored in the database; database keys are checked on
  the AI/AFK/logs routes.

## [0.9.5] - 2026-12-25

- Dangerous admin commands with safety layer, database-backed settings:
  retroactive milestone, 1 commit in this segment (target `8d2b11f`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.5).

### Added

- Implemented the dangerous/administrative bot commands in full:
  `/eval`, `/deploy`, `/database`, `/api`, `/broadcast`, `/logs`,
  `/reload`, `/webhook`, `/membership`, `/nuke`, `/backup`, `/logging`;
  all 100 planned commands are now implemented (132 registered, 0
  planned). Shared safety layer (`adminGuard.service.ts`): fail-closed
  owner/admin checks, confirmation for destructive actions, rate limits,
  secret redaction, audit logging; `/eval`, raw database queries and
  restart are gated by database bot settings (`evalEnabled`,
  `databaseQueryEnabled`, `deployRestartEnabled`) and off by default.
  `/impersonate` is restricted to guild admins and audit-logged.

- Bot command configuration is dynamic via the database instead of
  hardcoded or env-based: new `bot_setting` table with migration and
  seed defaults for owner ID, API base URLs/language, XP/reputation
  tuning, verify TTL, admin confirmation timeout, audit buffer limit,
  default welcome message and feature gates; refreshed at runtime.
  Environment variables remain only for secrets and the database
  connection.

## [0.9.4] - 2026-12-25

- Implement second batch of 43 planned commands: retroactive milestone,
  1 commit in this segment (target `366613e`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.4).

### Added

- Implemented another 43 planned bot commands (second batch, all
  non-dangerous ones: including `/levels`, `/giveaway`, `/counting`,
  `/connect-4`, `/weather`, `/automod` with filters, `/welcome`,
  `/verify`, `/reaction-role`); 124 registered commands in total. The 8
  dangerous commands (`/eval`, `/deploy`, `/database`, `/nuke`,
  `/broadcast`, `/reload`, `/webhook`, `/backup`) remain for a separate,
  security-reviewed batch. Batch 2 state is in memory like `/reminder`
  (reset on bot restart); details in `docs/reference/bot-commands.md`.

## [0.9.3] - 2026-12-25

- Implement first batch of 49 planned commands: retroactive milestone, 1
  commit in this segment (target `59feb5d`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.3).

### Added

- Implemented 49 previously planned bot commands (first batch, including
  `/calculate`, `/poll`, `/ticket`, `/rps`, and owner-only `/system`);
  81 registered commands in total. Overview and notes in
  `docs/reference/bot-commands.md`.

## [0.9.2] - 2026-12-25

- Release banner generator, titles and overview: retroactive milestone,
  1 commit in this segment (target `ca1d3fc`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.2).

## [0.9.1] - 2026-12-25

- Bump redis from 5.12.4 to 6.4.0: retroactive milestone, 1 commit in
  this segment (target `7f8f8fb`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.1).

## [0.9.0] - 2026-12-25

- Bump @sentry/profiling-node from 10.78.0 to 11.29.0: retroactive
  milestone, 1 commit in this segment (target `d758d15`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.9.0).

## [0.8.9] - 2026-12-25

- Bump stylelint-order from 6.0.4 to 9.0.0: retroactive milestone, 1
  commit in this segment (target `5016578`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.9).

## [0.8.8] - 2026-12-25

- Bump @types/body-parser from 1.19.6 to 2.2.0: retroactive milestone, 1
  commit in this segment (target `3058269`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.8).

## [0.8.7] - 2026-12-25

- Bump rate-limiter-flexible from 8.3.0 to 11.9.0: retroactive
  milestone, 1 commit in this segment (target `89ad29e`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.7).

## [0.8.6] - 2026-12-25

- Bump eslint-plugin-sonarjs from 3.0.7 to 4.2.3: retroactive milestone,
  1 commit in this segment (target `ff0a9b2`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.6).

## [0.8.5] - 2026-12-25

- List filter/sort/search, version 1.0.0-beta.1, small issue work:
  retroactive milestone, 1 commit in this segment (target `4333012`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.5).

### Added

- Generic API lists: `filter[field]=value` (repeated = IN),
  `sort`/`order` and `search`/`q` for all 27 CRUD resources, only via
  allowlists (`crudListFields`); unknown fields/values return 400, and
  the scope can never be widened.

- Migration `20261225_translation_consent` for the `/translate` consent
  table; legacy language-code fallback (`zh-Hans` -> `zh` and so on) for
  older LibreTranslate servers.

### Changed

- Version declared as 1.0.0-beta.1 in `package.json`,
  `package-lock.json`, the OpenAPI specification and the roadmap; the
  matching pre-release was published with the release chain on
  2026-12-25.

- Contact form validates input (required fields, e-mail format, no line
  breaks in the subject) and sets `Reply-To`.

### Removed

- Removed the unused `@azure/msal-node` dependency including the uuid
  override; MSAL is not used anywhere in the code.

## [0.8.4] - 2026-12-25

- Bump the github-actions group with 2 updates: retroactive milestone, 1
  commit in this segment (target `2997561`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.4).

## [0.8.3] - 2026-12-23

- Finish remaining issue work (CSP nonce, API docs, lint in CI):
  retroactive milestone, 1 commit in this segment (target `4048391`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.3).

## [0.8.2] - 2026-12-22

- Startup reproduction test for the client: retroactive milestone, 1
  commit in this segment (target `bdb6d1d`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.2).

## [0.8.1] - 2026-12-22

- Finish dependency triage and drop unused packages: retroactive
  milestone, 1 commit in this segment (target `e0a5eed`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.1).

## [0.8.0] - 2026-12-22

- Preserve command inventory and fixes: retroactive milestone, 1 commit
  in this segment (target `e0637d7`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.8.0).

## [0.7.9] - 2026-12-22

- Scorecard out of Code Scanning, cookies before CSRF: retroactive
  milestone, 1 commit in this segment (target `ccee373`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.9).

## [0.7.8] - 2026-12-22

- Bundle remaining local work (release workflow, consent retention,
  lint, wiki): retroactive milestone, 1 commit in this segment (target
  `a1b29fd`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.8).

### Added

- Release automation: release workflow on `vX.Y.Z` tags (version check
  against `package.json`, typecheck/tests/build, npm package as a
  release artefact), generated release notes, PR template, release
  documentation, this changelog.

- Translation consent revocation now sets `revokedAt` instead of
  deleting the record immediately, with a retention run deleting records
  after the configured retention period; wiki sources under `docs/wiki/`
  and real lint coverage for test files were bundled in the same change.

## [0.7.7] - 2026-12-22

- Bump @prisma/client from 6.19.3 to 7.10.1: retroactive milestone, 1
  commit in this segment (target `6fe18b0`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.7).

### Changed

- Prisma ORM migrated from 6 to 7: `@prisma/client`/`prisma` 7.10.1,
  MariaDB driver adapter for MySQL, `prisma.config.ts` instead of the
  datasource URL in the schema, `prisma-client` generator with output to
  `src/generated/prisma`. Minimum Node version rises to 20.19.0.

## [0.7.6] - 2026-12-22

- Finish translation hardening: retroactive milestone, 1 commit in this
  segment (target `3e82b01`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.6).

## [0.7.5] - 2026-12-22

- Self-host and pin frontend assets, build Tailwind locally: retroactive
  milestone, 2 commits in this segment (target `cee4617`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.5).

## [0.7.4] - 2026-12-22

- OpenSSF Scorecard workflow and policy hardening: retroactive
  milestone, 2 commits in this segment (target `e4d8349`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.4).

## [0.7.3] - 2026-12-22

- Complete OpenAPI spec for all mounted routes: retroactive milestone, 2
  commits in this segment (target `8716210`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.3).

## [0.7.2] - 2026-12-22

- Resolve dependency advisories and drop unused MongoDB stack:
  retroactive milestone, 2 commits in this segment (target `fce62d7`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.2).

## [0.7.1] - 2026-12-22

- Align advisory record with merged dependency fixes: retroactive
  milestone, 2 commits in this segment (target `4e5c418`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.1).

## [0.7.0] - 2026-12-22

- Resolve dependency advisories and drop unused MongoDB stack:
  retroactive milestone, 2 commits in this segment (target `cc88a19`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.7.0).

## [0.6.9] - 2026-12-22

- Bump mysql2 to 3.27.0 (GHSA-f763-mv98-7rv9): retroactive milestone, 2
  commits in this segment (target `46111e6`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.9).

## [0.6.8] - 2026-12-22

- Sanitize log values and patch vulnerable dependencies: retroactive
  milestone, 2 commits in this segment (target `df661f6`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.8).

## [0.6.7] - 2026-12-22

- Align workflow documentation with actual state: retroactive milestone,
  2 commits in this segment (target `a7544a2`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.7).

## [0.6.6] - 2026-12-21

- Sanitize log values and patch vulnerable dependencies: retroactive
  milestone, 2 commits in this segment (target `2a2a0c4`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.6).

## [0.6.5] - 2026-12-21

- Branding: vector banner (SVG) and Open Graph image, README uses
  repository assets: retroactive milestone, 2 commits in this segment
  (target `0136ac5`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.5).

## [0.6.4] - 2026-12-21

- Badge rows sized from real text metrics, one pill per technology:
  retroactive milestone, 2 commits in this segment (target `4e71e13`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.4).

## [0.6.3] - 2026-12-21

- Redesign logo and rich product-collage banner/OG image: retroactive
  milestone, 2 commits in this segment (target `0112c3f`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.3).

## [0.6.2] - 2026-12-21

- Discord owner link coverage and database integration test in CI:
  retroactive milestone, 2 commits in this segment (target `4a5548e`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.2).

## [0.6.1] - 2026-12-19

- Bump pm2 from 6.0.14 to 7.0.0: retroactive milestone, 2 commits in
  this segment (target `1685b26`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.1).

## [0.6.0] - 2026-12-19

- Bump glob from 10.4.5 to 10.5.0 in the npm_and_yarn group across 1
  directory: retroactive milestone, 2 commits in this segment (target
  `7c853fc`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.6.0).

## [0.5.9] - 2026-12-19

- Merge main into dependency branches: retroactive milestone, 2 commits
  in this segment (target `f77e0c4`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.9).

## [0.5.8] - 2026-12-19

- Bump pm2 from 6.0.14 to 7.0.0: retroactive milestone, 2 commits in
  this segment (target `d758256`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.8).

## [0.5.7] - 2026-12-19

- Package.json and package-lock.json to reduce vulnerabilities:
  retroactive milestone, 2 commits in this segment (target `348a9aa`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.7).

## [0.5.6] - 2026-12-19

- Bump dotenv from 17.4.2 to 18.0.10: retroactive milestone, 2 commits
  in this segment (target `5b4d071`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.6).

## [0.5.5] - 2026-12-19

- Revert stylelint-config-standard 41 merge: retroactive milestone, 2
  commits in this segment (target `be039b8`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.5).

## [0.5.4] - 2026-12-19

- Bump @sentry/cli from 2.58.6 to 3.8.2: retroactive milestone, 2
  commits in this segment (target `73f476c`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.4).

## [0.5.3] - 2026-12-19

- Bump web-vitals from 5.3.0 to 6.2.3: retroactive milestone, 2 commits
  in this segment (target `72d9afb`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.3).

## [0.5.2] - 2026-12-19

- Bump fast-uri from 3.1.0 to 3.1.9: retroactive milestone, 2 commits in
  this segment (target `60d5282`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.2).

## [0.5.1] - 2026-12-19

- Bump moment from 2.30.1 to 2.31.0: retroactive milestone, 2 commits in
  this segment (target `a0f1b61`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.1).

## [0.5.0] - 2026-12-19

- Bump @humanfs/node from 0.16.7 to 0.16.8: retroactive milestone, 2
  commits in this segment (target `41a6769`). Full commit list in the
  [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.5.0).

## [0.4.9] - 2026-12-19

- Bump handlebars from 4.7.8 to 4.7.10: retroactive milestone, 2 commits
  in this segment (target `5966d84`). Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.9).

## [0.4.8] - 2026-12-19

- Bump baseline-browser-mapping from 2.8.20 to 2.11.38: retroactive
  milestone, 2 commits in this segment (target `5ae28f7`). Full commit
  list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.8).

## [0.4.7] - 2026-12-17

- Baseline before the changelog. Release notes:
  [v0.4.7](https://github.com/VectoDE/NodCord/releases/tag/v0.4.7).

- Baseline before this changelog was introduced: the state of `main` at
  the release, with `package.json` version 0.4.7. Published on
  2026-12-17, before the retroactive chain; its notes and banner were
  later brought to the chain standard without moving the tag or target.
  Earlier changes can be traced via the Git history and the version
  segments below.

## [0.4.6] - 2026-12-17

- Retroactive milestone: 9 commits in this segment (target `8b585ba`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.6).

### Security

- Roles come exclusively from the database, no longer from JWT claims;
  role revocation takes effect immediately, token refresh loads the role
  fresh and rejects deleted users.

- Members read projects/organisations/groups/chats via the member tables
  instead of JSON fields; JSON members can no longer be set via the API.

- Comments only on published blogs in the own tenant, replies only to
  approved comments.

- Unknown body fields return 400 instead of being silently discarded.

- Developer programme application opened to non-members (one application
  per user, approval by admins only).

- Feedback/tickets get an owner reference via `ownerUserId` /
  `User.discordId` (apply the schema change to the database before
  deploying).

- Products and approved comments stay fail-closed non-public.

## [0.4.5] - 2026-12-17

- Retroactive milestone: 9 commits in this segment (target `f1164c9`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.5).

### Security

- API pipeline: rate limiters run before the CORS check (rejected
  origins and preflights are counted), 429 responses still carry
  `Access-Control-Allow-Origin` for allowed origins.

- `/system/ready` returns only `ok`/latency per dependency to anonymous
  clients, no internal error texts; `monitorLimiter` also applies to
  `/system/health` and `/system/ready`.

- `/system/metrics` requires the `admin` role.

## [0.4.4] - 2026-11-19

- Retroactive milestone: 9 commits in this segment (target `0c02799`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.4).

## [0.4.3] - 2026-11-19

- Retroactive milestone: 9 commits in this segment (target `793b6b3`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.3).

## [0.4.2] - 2026-11-18

- Retroactive milestone: 9 commits in this segment (target `3f6cb1d`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.2).

## [0.4.1] - 2025-11-02

- Retroactive milestone: 9 commits in this segment (target `6f5c1cf`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.1).

## [0.4.0] - 2025-10-23

- Retroactive milestone: 9 commits in this segment (target `098b4ec`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.4.0).

## [0.3.9] - 2025-10-23

- Retroactive milestone: 9 commits in this segment (target `91d4474`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.9).

## [0.3.8] - 2025-10-22

- Retroactive milestone: 9 commits in this segment (target `20384f7`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.8).

## [0.3.7] - 2025-10-22

- Retroactive milestone: 9 commits in this segment (target `c5a041e`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.7).

## [0.3.6] - 2024-09-20

- Retroactive milestone: 9 commits in this segment (target `f0e451d`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.6).

## [0.3.5] - 2024-09-16

- Retroactive milestone: 9 commits in this segment (target `07013b0`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.5).

## [0.3.4] - 2024-09-08

- Retroactive milestone: 9 commits in this segment (target `fc0294e`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.4).

## [0.3.3] - 2024-09-03

- Retroactive milestone: 9 commits in this segment (target `c10fd2e`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.3).

## [0.3.2] - 2024-08-28

- Retroactive milestone: 9 commits in this segment (target `485f791`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.2).

## [0.3.1] - 2024-08-27

- Retroactive milestone: 9 commits in this segment (target `56bd145`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.1).

## [0.3.0] - 2024-08-16

- Retroactive milestone: 9 commits in this segment (target `19a6dec`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.3.0).

## [0.2.9] - 2024-08-12

- Retroactive milestone: 9 commits in this segment (target `bc47149`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.9).

## [0.2.8] - 2024-08-07

- Retroactive milestone: 9 commits in this segment (target `3a7b3be`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.8).

## [0.2.7] - 2024-08-03

- Retroactive milestone: 9 commits in this segment (target `ab8ff9b`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.7).

## [0.2.6] - 2024-08-02

- Retroactive milestone: 9 commits in this segment (target `5c098e1`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.6).

## [0.2.5] - 2024-08-02

- Retroactive milestone: 9 commits in this segment (target `6fd52ac`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.5).

## [0.2.4] - 2024-08-02

- Retroactive milestone: 9 commits in this segment (target `bc6cce0`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.4).

## [0.2.3] - 2024-08-02

- Retroactive milestone: 9 commits in this segment (target `bd74954`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.3).

## [0.2.2] - 2024-07-31

- Retroactive milestone: 9 commits in this segment (target `e67e0bc`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.2).

## [0.2.1] - 2024-07-31

- Retroactive milestone: 9 commits in this segment (target `9a608cf`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.1).

## [0.2.0] - 2024-07-31

- Retroactive milestone: 9 commits in this segment (target `8c057db`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.2.0).

## [0.1.9] - 2024-07-31

- Retroactive milestone: 9 commits in this segment (target `89d44f4`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.9).

## [0.1.8] - 2024-07-31

- Retroactive milestone: 9 commits in this segment (target `ed6d17f`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.8).

## [0.1.7] - 2024-07-31

- Retroactive milestone: 9 commits in this segment (target `647dd73`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.7).

## [0.1.6] - 2024-07-31

- Retroactive milestone: 9 commits in this segment (target `cd7a55e`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.6).

## [0.1.5] - 2024-07-30

- Retroactive milestone: 9 commits in this segment (target `cb320f9`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.5).

## [0.1.4] - 2024-07-30

- Retroactive milestone: 9 commits in this segment (target `a90ccd2`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.4).

## [0.1.3] - 2024-07-30

- Retroactive milestone: 10 commits in this segment (target `005e1a6`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.3).

## [0.1.2] - 2024-07-29

- Retroactive milestone: 10 commits in this segment (target `61c0994`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.2).

## [0.1.1] - 2024-07-28

- Retroactive milestone: 10 commits in this segment (target `dca0d45`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.1).

## [0.1.0] - 2024-07-28

- Retroactive milestone: 10 commits in this segment (target `b0c7202`).
  Full commit list in the [release
  notes](https://github.com/VectoDE/NodCord/releases/tag/v0.1.0).
