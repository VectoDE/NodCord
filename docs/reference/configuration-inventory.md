# Configuration inventory (#204)

Owner rule: dynamic configuration lives in the database and is changeable
at runtime; environment variables are only for secrets and the database
connection. This inventory classifies every configuration key measured on
2026-12-25 after PR #211 and updated after the follow-up slices: 38 keys
remain in `.env.example`, and the table covers 90 keys in total
(including keys already moved out of the environment and the two
CloudNet JSON keys the first inventory missed).

Categories:

- **Secret** — stays in the environment (21 keys).
- **Database connection** — stays in the environment
  (2 keys: `DATABASE_URL` and `DATABASE_URL_TEST`).
- **Startup** — needed before the database is reachable, binds the
  process, or is a security boundary (origin allowlists, proxy hops);
  stays in the environment unless a later change proves a safe
  database-backed read at the same point (15 keys).
- **Database (done)** — already moved to `bot_setting` /
  `system_setting`, read at runtime, or removed as a fixed seed code
  default (52 keys in this table; earlier slices:
  `defaultLocale`, `defaultPrefix`, `guildPrefixCacheTtlMs`, `ownerId`,
  API key issuance limits).
- **Dynamic (todo)** — non-secret and runtime-changeable in principle;
  move to the database in follow-up slices with migrations, seeds,
  runtime reads with fallbacks, tests, and documentation
  (0 keys: `JWT_ALG` was the last one and moved to the `jwtAlgorithm`
  bot setting after the key-rotation review below).

| Key                                  | Category            | Note                                                                                                       |
| ------------------------------------ | ------------------- | ---------------------------------------------------------------------------------------------------------- |
| `ACCESS_TOKEN_SECRET`                | Secret              | JWT signing secret                                                                                         |
| `API_BASE_URL`                       | Startup             | API base URL used by dashboard routers (97 reads); move with router refactor                               |
| `API_HTTPS`                          | Startup             | Scheme for API URL building in dashboard routers                                                           |
| `API_KEY`                            | Secret              | Shared API key                                                                                             |
| `API_KEY_PEPPER`                     | Secret              | API key hash pepper                                                                                        |
| `API_PORT`                           | Startup             | API listen port / URL building in dashboard routers                                                        |
| `API_STATUS`                         | Database (done)     | Moved to `bot_setting` key `apiStatus` (#204)                                                              |
| `API_VERSION`                        | Database (done)     | Moved to `bot_setting` key `apiVersion` (#204)                                                             |
| `BASE_URL`                           | Startup             | Public base URL (callback/origin checks)                                                                   |
| `BOT_API_KEY`                        | Secret              | Bot-to-API shared key                                                                                      |
| `BOT_TOKEN`                          | Secret              | Discord bot token (legacy name)                                                                            |
| `CLIENT_BASE_URL`                    | Startup             | Client base URL (CORS/CSRF origin allowlist)                                                               |
| `CLIENT_HTTPS`                       | Startup             | Client scheme                                                                                              |
| `CLIENT_ID`                          | Database (done)     | Moved to `bot_setting` key `discordClientId` (#204)                                                        |
| `CLIENT_PORT`                        | Startup             | Client listen port                                                                                         |
| `CLIENT_TRUSTED_ORIGINS`             | Startup             | CORS/CSRF origin allowlist; security boundary, keep in env                                                 |
| `CLOUDNET_STATUS`                    | Database (done)     | Moved to `bot_setting` key `cloudnetStatus` (#204)                                                         |
| `CLOUDNET_VERSION`                   | Database (done)     | Moved to `bot_setting` key `cloudnetVersion` (#204)                                                        |
| `CLOUDNET_NODES_JSON`                | Database (done)     | Moved to `bot_setting` key `cloudnetNodes` (JSON array) (#204)                                             |
| `CLOUDNET_SERVICES_JSON`             | Database (done)     | Moved to `bot_setting` key `cloudnetServices` (JSON array) (#204)                                          |
| `CONTACT_EMAIL`                      | Database (done)     | Moved to `bot_setting` key `contactEmail` (#204)                                                           |
| `CONTACT_SMTP_HOST`                  | Database (done)     | Moved to `bot_setting` key `contactSmtpHost` (#204)                                                        |
| `CONTACT_SMTP_PASS`                  | Secret              | Contact SMTP password                                                                                      |
| `CONTACT_SMTP_PORT`                  | Database (done)     | Moved to `bot_setting` key `contactSmtpPort` (#204)                                                        |
| `CONTACT_SMTP_SECURE`                | Database (done)     | Moved to `bot_setting` key `contactSmtpSecure` (#204)                                                      |
| `CONTACT_SMTP_USER`                  | Database (done)     | Moved to `bot_setting` key `contactSmtpUser` (#204)                                                        |
| `COOKIE_DOMAIN`                      | Database (done)     | Moved to `bot_setting` key `cookieDomain` (#171)                                                           |
| `COOKIE_SECURE`                      | Database (done)     | Moved to `bot_setting` key `cookieSecure` (null = automatic, Secure in production) (#171)                  |
| `CSRF_SECRET`                        | Secret              | CSRF signing secret                                                                                        |
| `DATABASE_STATUS`                    | Database (done)     | Moved to `bot_setting` key `databaseStatus` (#204)                                                         |
| `DATABASE_URL`                       | Database connection | Primary database URL                                                                                       |
| `DATABASE_URL_TEST`                  | Database connection | Test database URL (test code)                                                                              |
| `DEV_GUILD_ID`                       | Database (done)     | Moved to `bot_setting` key `discordDevGuildId` (#204)                                                      |
| `DISABLE_PRISMA`                     | Startup             | Disables Prisma at boot                                                                                    |
| `DISCORD_BOT_TOKEN`                  | Secret              | Discord bot token                                                                                          |
| `DISCORD_CLIENT_ID`                  | Database (done)     | Moved to `bot_setting` key `discordClientId` (#204)                                                        |
| `DISCORD_CLIENT_SECRET`              | Secret              | Discord OAuth client secret                                                                                |
| `DISCORD_DEV_GUILD_ID`               | Database (done)     | Moved to `bot_setting` key `discordDevGuildId` (#204)                                                      |
| `DISCORD_REPORT_CHANNEL`             | Database (done)     | Moved to `bot_setting` key `discordReportChannelId` (#204)                                                 |
| `DISCORD_SUPPORT_SERVER`             | Database (done)     | Moved to `bot_setting` key `discordSupportServerUrl` (#204)                                                |
| `JWT_ACCESS_EXPIRES`                 | Database (done)     | Moved to `bot_setting` key `jwtAccessExpires` (#204)                                                       |
| `JWT_ALG`                            | Database (done)     | Moved to `bot_setting` key `jwtAlgorithm` after key-rotation review (#204)                                 |
| `JWT_AUDIENCE`                       | Database (done)     | Moved to `bot_setting` key `jwtAudience` (#204)                                                            |
| `JWT_CLOCK_TOLERANCE`                | Database (done)     | Moved to `bot_setting` key `jwtClockToleranceSec` (#204)                                                   |
| `JWT_ISSUER`                         | Database (done)     | Moved to `bot_setting` key `jwtIssuer` (#204)                                                              |
| `JWT_PRIVATE_KEY`                    | Secret              | JWT private key material                                                                                   |
| `JWT_PRIVATE_KEY_PATH`               | Startup             | Path to JWT private key file                                                                               |
| `JWT_PUBLIC_KEY`                     | Secret              | JWT public key material (paired with private key)                                                          |
| `JWT_PUBLIC_KEY_PATH`                | Startup             | Path to JWT public key file                                                                                |
| `JWT_REFRESH_EXPIRES`                | Database (done)     | Moved to `bot_setting` key `jwtRefreshExpires` (#204)                                                      |
| `JWT_SECRET`                         | Secret              | JWT signing secret                                                                                         |
| `LIBRETRANSLATE_API_KEY`             | Secret              | LibreTranslate API key                                                                                     |
| `LIBRETRANSLATE_URL`                 | Database (done)     | Moved to `bot_setting` key `libretranslateUrl` (#204)                                                      |
| `NODE_ENV`                           | Startup             | Process environment; selects behaviour before DB access                                                    |
| `PORT`                               | Startup             | Listen port (process binding)                                                                              |
| `PUBLIC_AI_API_KEY`                  | Secret              | AI provider API key                                                                                        |
| `PUBLIC_AI_ENDPOINT`                 | Database (done)     | Moved to `bot_setting` key `aiEndpoint` (#204)                                                             |
| `PUBLIC_AI_MODEL`                    | Database (done)     | Moved to `bot_setting` key `aiModel` (#204)                                                                |
| `PUBLIC_AI_PROVIDER`                 | Database (done)     | Moved to `bot_setting` key `aiProvider` (#204)                                                             |
| `PUBLIC_AI_TIMEOUT_MS`               | Database (done)     | Moved to `bot_setting` key `aiTimeoutMs` (#204)                                                            |
| `SEED_ADMIN_EMAIL`                   | Database (done)     | Removed: seed identity/cost is a fixed code default, seeds run before database configuration exists (#204) |
| `SEED_ADMIN_USERNAME`                | Database (done)     | Removed: seed identity/cost is a fixed code default, seeds run before database configuration exists (#204) |
| `SEED_BCRYPT_COST`                   | Database (done)     | Removed: seed identity/cost is a fixed code default, seeds run before database configuration exists (#204) |
| `SEED_DEFAULT_USER_PASSWORD`         | Secret              | Seed user password (seed-time only)                                                                        |
| `SEED_MODERATOR_EMAIL`               | Database (done)     | Removed: seed identity/cost is a fixed code default, seeds run before database configuration exists (#204) |
| `SEED_MODERATOR_USERNAME`            | Database (done)     | Removed: seed identity/cost is a fixed code default, seeds run before database configuration exists (#204) |
| `SEED_USER_EMAIL`                    | Database (done)     | Removed: seed identity/cost is a fixed code default, seeds run before database configuration exists (#204) |
| `SEED_USER_USERNAME`                 | Database (done)     | Removed: seed identity/cost is a fixed code default, seeds run before database configuration exists (#204) |
| `SERVICE_NAME`                       | Database (done)     | Moved to `bot_setting` key `serviceName` (#204)                                                            |
| `SESSION_SECRET`                     | Secret              | Session signing secret                                                                                     |
| `SMS_API_KEY`                        | Secret              | SMS provider account key                                                                                   |
| `SMS_API_SECRET`                     | Secret              | SMS provider secret                                                                                        |
| `SMS_BASE_URL`                       | Database (done)     | Moved to `bot_setting` key `smsBaseUrl` (#204)                                                             |
| `SMS_FROM`                           | Database (done)     | Moved to `bot_setting` key `smsFrom` (#204)                                                                |
| `SMS_MAX_RETRIES`                    | Database (done)     | Moved to `bot_setting` key `smsMaxRetries` (#204)                                                          |
| `SMS_PROVIDER`                       | Database (done)     | Moved to `bot_setting` key `smsProvider` (#204)                                                            |
| `SMS_RATE_LIMIT_MS`                  | Database (done)     | Moved to `bot_setting` key `smsRateLimitMs` (#204)                                                         |
| `SMS_RETRY_DELAY_MS`                 | Database (done)     | Moved to `bot_setting` key `smsRetryDelayMs` (#204)                                                        |
| `SMTP_HOST`                          | Database (done)     | Moved to `bot_setting` key `smtpHost` (#204)                                                               |
| `SMTP_PASS`                          | Secret              | SMTP password                                                                                              |
| `SMTP_PORT`                          | Database (done)     | Moved to `bot_setting` key `smtpPort` (#204)                                                               |
| `SMTP_SECURE`                        | Database (done)     | Moved to `bot_setting` key `smtpSecure` (#204)                                                             |
| `SMTP_USER`                          | Database (done)     | Moved to `bot_setting` key `smtpUser` (#204)                                                               |
| `STRIPE_CANCEL_URL`                  | Database (done)     | Moved to `bot_setting` key `stripeCancelUrl` (#204)                                                        |
| `STRIPE_SECRET_KEY`                  | Secret              | Stripe secret key                                                                                          |
| `STRIPE_SUCCESS_URL`                 | Database (done)     | Moved to `bot_setting` key `stripeSuccessUrl` (#204)                                                       |
| `STRIPE_WEBHOOK_SECRET`              | Secret              | Stripe webhook signing secret                                                                              |
| `TRUST_PROXY_HOPS`                   | Startup             | Reverse-proxy hop count; security boundary, keep in env                                                    |
| `TRANSLATION_CONSENT_RETENTION_DAYS` | Database (done)     | Moved to `bot_setting` key `translationConsentRetentionDays` (default 1095) (#171)                         |
| `TZ`                                 | Startup             | Process time zone                                                                                          |

## Moved in the AI/SMS slice

AI provider configuration (`aiProvider`, `aiModel`, `aiEndpoint`,
`aiTimeoutMs`) and SMS configuration (`smsProvider`, `smsBaseUrl`,
`smsFrom`, `smsMaxRetries`, `smsRetryDelayMs`, `smsRateLimitMs`) are
`bot_setting` rows seeded by migration
`20261226_ai_sms_bot_settings` and by the bot-settings seed (defaults in
`BOT_SETTING_DEFAULTS`). `resolveAiConfig()` / `resolveSmsConfig()` read
them at call time; the in-memory settings cache refreshes periodically,
so changes apply without a redeploy. Only `PUBLIC_AI_API_KEY`,
`SMS_API_KEY`, and `SMS_API_SECRET` remain in the environment. The
migrated keys were removed from `.env.example`.

Note: the previous code defaults for SMS retry/rate-limit delays
(300 ms / 500 ms) are kept as the database defaults; `.env.example`
previously documented 1000 ms for both, which never matched the code.

## Moved in the dynamic-configuration slice

Status/version labels (`serviceName`, `apiStatus`, `apiVersion`,
`databaseStatus`, `cloudnetStatus`, `cloudnetVersion`), the CloudNet
node/service lists (`cloudnetNodes`, `cloudnetServices` as JSON
arrays), SMTP and contact-mail configuration (`smtpHost`, `smtpPort`,
`smtpSecure`, `smtpUser`, `contactSmtpHost`, `contactSmtpPort`,
`contactSmtpSecure`, `contactSmtpUser`, `contactEmail`), Stripe
checkout redirect URLs (`stripeSuccessUrl`, `stripeCancelUrl`), public
Discord IDs/URLs (`discordClientId`, `discordDevGuildId`,
`discordReportChannelId`, `discordSupportServerUrl`), JWT claims and
lifetimes (`jwtIssuer`, `jwtAudience`, `jwtAccessExpires`,
`jwtRefreshExpires`, `jwtClockToleranceSec`) and the LibreTranslate
base URL (`libretranslateUrl`, SSRF validation unchanged) are
`bot_setting` rows seeded by migration
`20261227_dynamic_config_bot_settings` and by the bot-settings seed,
read at call time. Only the matching secrets stay in the environment
(SMTP/contact passwords, Stripe keys, Discord client secret, JWT
signing keys/secrets, LibreTranslate API key). Seed identities and the
seed bcrypt cost are fixed code defaults now: seeds run before any
database configuration can exist, so they are not environment
configuration; only seed passwords come from the environment. The
migrated keys were removed from `.env.example` (80 to 44 keys).
Operators copy previous environment values into the new rows once;
empty ID/URL rows keep the previous "not configured" behaviour, and
changing `jwtIssuer`/`jwtAudience` invalidates previously issued
tokens. Database settings are loaded before the API, bot and client
start and refreshed periodically, so changes apply at runtime.

Final slice: `JWT_ALG` moved to the `jwtAlgorithm` bot setting
(migration `20261228_jwt_algorithm_i18n_overrides`, seed default
`HS256`, `.env.example` 44 to 43 keys). Key-rotation review: only
`HS256`/`RS256` are accepted and any other value fails closed;
verification allows exactly the configured algorithm with its matching
key (HMAC secret vs. RSA public key), so algorithm confusion is not
possible, and caller options can no longer override the algorithm or
the issuer/audience claims when signing. Switching the algorithm
invalidates issued tokens; operators who previously used
`JWT_ALG=RS256` set the row to `"RS256"` and keep the RSA keys
provisioned in the environment. The same migration seeds
`i18nOverrides` for runtime-editable catalog texts (#171).

Remaining: only the startup category above (needed before the
database is reachable, binds the process, or is a security boundary),
plus secrets and the database connection. The dynamic category is
empty, which completes #204.

Follow-up slice (#171): the token cookie flags (`cookieDomain`,
`cookieSecure`) and the revoked-consent retention period
(`translationConsentRetentionDays`, previously a commented-out
environment key the first inventory missed) moved to `bot_setting`
(migration `20261229_cookie_consent_bot_settings`, seed defaults,
call-time reads, `.env.example` 40 to 38 keys). `cookieSecure` is
tri-state: the seeded `null` keeps the automatic default (Secure in
production), so a missing row cannot downgrade production cookies;
only an explicit `true`/`false` row overrides it. Operators copy
previous environment values into the rows once.
