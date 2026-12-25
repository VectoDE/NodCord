# Configuration inventory (#204)

Owner rule: dynamic configuration lives in the database and is changeable
at runtime; environment variables are only for secrets and the database
connection. This inventory classifies every configuration key measured on
2026-12-25 after PR #211: 74 `process.env` keys in `src/` (396 reads) and
90 keys in `.env.example`. Keys only present in `.env.example` (seed,
database URLs, LibreTranslate) are included, so the table covers
91 keys in total.

Categories:

- **Secret** — stays in the environment (21 keys).
- **Database connection** — stays in the environment
  (6 keys).
- **Startup** — needed before the database is reachable, binds the
  process, or is a security boundary (origin allowlists, proxy hops);
  stays in the environment unless a later change proves a safe
  database-backed read at the same point (17 keys).
- **Database (done)** — already moved to `bot_setting` /
  `system_setting`, read at runtime (10 keys in
  this table; earlier slices: `defaultLocale`, `defaultPrefix`,
  `guildPrefixCacheTtlMs`, `ownerId`, API key issuance limits).
- **Dynamic (todo)** — non-secret and runtime-changeable in principle;
  move to the database in follow-up slices with migrations, seeds,
  runtime reads with fallbacks, tests, and documentation
  (37 keys). This issue stays open until this
  category is empty.

| Key                          | Category            | Note                                                                         |
| ---------------------------- | ------------------- | ---------------------------------------------------------------------------- |
| `ACCESS_TOKEN_SECRET`        | Secret              | JWT signing secret                                                           |
| `API_BASE_URL`               | Startup             | API base URL used by dashboard routers (97 reads); move with router refactor |
| `API_HTTPS`                  | Startup             | Scheme for API URL building in dashboard routers                             |
| `API_KEY`                    | Secret              | Shared API key                                                               |
| `API_KEY_PEPPER`             | Secret              | API key hash pepper                                                          |
| `API_PORT`                   | Startup             | API listen port / URL building in dashboard routers                          |
| `API_STATUS`                 | Dynamic (todo)      | Reported API status text                                                     |
| `API_VERSION`                | Dynamic (todo)      | Reported API version label                                                   |
| `BASE_URL`                   | Startup             | Public base URL (callback/origin checks)                                     |
| `BOT_API_KEY`                | Secret              | Bot-to-API shared key                                                        |
| `BOT_TOKEN`                  | Secret              | Discord bot token (legacy name)                                              |
| `CLIENT_BASE_URL`            | Startup             | Client base URL (CORS/CSRF origin allowlist)                                 |
| `CLIENT_HTTPS`               | Startup             | Client scheme                                                                |
| `CLIENT_ID`                  | Dynamic (todo)      | Discord client ID (legacy name)                                              |
| `CLIENT_PORT`                | Startup             | Client listen port                                                           |
| `CLIENT_TRUSTED_ORIGINS`     | Startup             | CORS/CSRF origin allowlist; security boundary, keep in env                   |
| `CLOUDNET_STATUS`            | Dynamic (todo)      | Reported CloudNet status text                                                |
| `CLOUDNET_VERSION`           | Dynamic (todo)      | Reported CloudNet version label                                              |
| `CONTACT_EMAIL`              | Dynamic (todo)      | Public contact address                                                       |
| `CONTACT_SMTP_HOST`          | Dynamic (todo)      | Contact SMTP host                                                            |
| `CONTACT_SMTP_PASS`          | Secret              | Contact SMTP password                                                        |
| `CONTACT_SMTP_PORT`          | Dynamic (todo)      | Contact SMTP port                                                            |
| `CONTACT_SMTP_SECURE`        | Dynamic (todo)      | Contact SMTP TLS flag                                                        |
| `CONTACT_SMTP_USER`          | Dynamic (todo)      | Contact SMTP user name                                                       |
| `COOKIE_DOMAIN`              | Startup             | Cookie domain (session setup)                                                |
| `COOKIE_SECURE`              | Startup             | Secure cookie flag (session setup)                                           |
| `CSRF_SECRET`                | Secret              | CSRF signing secret                                                          |
| `DATABASE_STATUS`            | Dynamic (todo)      | Reported database status text                                                |
| `DATABASE_URL`               | Database connection | Primary database URL                                                         |
| `DATABASE_URL_TEST`          | Database connection | Test database URL (test code)                                                |
| `DEV_DATABASE_URL`           | Database connection | Development database URL                                                     |
| `DEV_GUILD_ID`               | Dynamic (todo)      | Development guild ID (legacy name)                                           |
| `DISABLE_PRISMA`             | Startup             | Disables Prisma at boot                                                      |
| `DISCORD_BOT_TOKEN`          | Secret              | Discord bot token                                                            |
| `DISCORD_CLIENT_ID`          | Dynamic (todo)      | Discord application client ID (not a secret)                                 |
| `DISCORD_CLIENT_SECRET`      | Secret              | Discord OAuth client secret                                                  |
| `DISCORD_DEV_GUILD_ID`       | Dynamic (todo)      | Development guild ID                                                         |
| `DISCORD_REPORT_CHANNEL`     | Dynamic (todo)      | Bug report channel ID                                                        |
| `DISCORD_SUPPORT_SERVER`     | Dynamic (todo)      | Support server invite/ID                                                     |
| `JWT_ACCESS_EXPIRES`         | Dynamic (todo)      | Access token lifetime                                                        |
| `JWT_ALG`                    | Dynamic (todo)      | JWT algorithm; move only with key-rotation review                            |
| `JWT_AUDIENCE`               | Dynamic (todo)      | JWT audience claim                                                           |
| `JWT_CLOCK_TOLERANCE`        | Dynamic (todo)      | JWT clock tolerance                                                          |
| `JWT_ISSUER`                 | Dynamic (todo)      | JWT issuer claim                                                             |
| `JWT_PRIVATE_KEY`            | Secret              | JWT private key material                                                     |
| `JWT_PRIVATE_KEY_PATH`       | Startup             | Path to JWT private key file                                                 |
| `JWT_PUBLIC_KEY`             | Secret              | JWT public key material (paired with private key)                            |
| `JWT_PUBLIC_KEY_PATH`        | Startup             | Path to JWT public key file                                                  |
| `JWT_REFRESH_EXPIRES`        | Dynamic (todo)      | Refresh token lifetime                                                       |
| `JWT_SECRET`                 | Secret              | JWT signing secret                                                           |
| `LIBRETRANSLATE_API_KEY`     | Secret              | LibreTranslate API key                                                       |
| `LIBRETRANSLATE_URL`         | Dynamic (todo)      | Self-hosted LibreTranslate URL; SSRF allowlist rules must move with it       |
| `NODE_ENV`                   | Startup             | Process environment; selects behaviour before DB access                      |
| `PORT`                       | Startup             | Listen port (process binding)                                                |
| `PROD_DATABASE_URL`          | Database connection | Production database URL                                                      |
| `PUBLIC_AI_API_KEY`          | Secret              | AI provider API key                                                          |
| `PUBLIC_AI_ENDPOINT`         | Database (done)     | Moved to `bot_setting` key `aiEndpoint` (#204)                               |
| `PUBLIC_AI_MODEL`            | Database (done)     | Moved to `bot_setting` key `aiModel` (#204)                                  |
| `PUBLIC_AI_PROVIDER`         | Database (done)     | Moved to `bot_setting` key `aiProvider` (#204)                               |
| `PUBLIC_AI_TIMEOUT_MS`       | Database (done)     | Moved to `bot_setting` key `aiTimeoutMs` (#204)                              |
| `SEED_ADMIN_EMAIL`           | Dynamic (todo)      | Seed admin email (seed-time)                                                 |
| `SEED_ADMIN_USERNAME`        | Dynamic (todo)      | Seed admin user name (seed-time)                                             |
| `SEED_BCRYPT_COST`           | Dynamic (todo)      | Seed bcrypt cost (seed-time)                                                 |
| `SEED_DEFAULT_USER_PASSWORD` | Secret              | Seed user password (seed-time only)                                          |
| `SEED_MODERATOR_EMAIL`       | Dynamic (todo)      | Seed moderator email (seed-time)                                             |
| `SEED_MODERATOR_USERNAME`    | Dynamic (todo)      | Seed moderator user name (seed-time)                                         |
| `SEED_USER_EMAIL`            | Dynamic (todo)      | Seed user email (seed-time)                                                  |
| `SEED_USER_USERNAME`         | Dynamic (todo)      | Seed user name (seed-time)                                                   |
| `SERVICE_NAME`               | Dynamic (todo)      | Reported service name                                                        |
| `SESSION_SECRET`             | Secret              | Session signing secret                                                       |
| `SMS_API_KEY`                | Secret              | SMS provider account key                                                     |
| `SMS_API_SECRET`             | Secret              | SMS provider secret                                                          |
| `SMS_BASE_URL`               | Database (done)     | Moved to `bot_setting` key `smsBaseUrl` (#204)                               |
| `SMS_FROM`                   | Database (done)     | Moved to `bot_setting` key `smsFrom` (#204)                                  |
| `SMS_MAX_RETRIES`            | Database (done)     | Moved to `bot_setting` key `smsMaxRetries` (#204)                            |
| `SMS_PROVIDER`               | Database (done)     | Moved to `bot_setting` key `smsProvider` (#204)                              |
| `SMS_RATE_LIMIT_MS`          | Database (done)     | Moved to `bot_setting` key `smsRateLimitMs` (#204)                           |
| `SMS_RETRY_DELAY_MS`         | Database (done)     | Moved to `bot_setting` key `smsRetryDelayMs` (#204)                          |
| `SMTP_HOST`                  | Dynamic (todo)      | SMTP host                                                                    |
| `SMTP_PASS`                  | Secret              | SMTP password                                                                |
| `SMTP_PORT`                  | Dynamic (todo)      | SMTP port                                                                    |
| `SMTP_SECURE`                | Dynamic (todo)      | SMTP TLS flag                                                                |
| `SMTP_USER`                  | Dynamic (todo)      | SMTP user name                                                               |
| `STAGING_DATABASE_URL`       | Database connection | Staging database URL                                                         |
| `STRIPE_CANCEL_URL`          | Dynamic (todo)      | Checkout cancel redirect URL                                                 |
| `STRIPE_SECRET_KEY`          | Secret              | Stripe secret key                                                            |
| `STRIPE_SUCCESS_URL`         | Dynamic (todo)      | Checkout success redirect URL                                                |
| `STRIPE_WEBHOOK_SECRET`      | Secret              | Stripe webhook signing secret                                                |
| `TEST_DATABASE_URL`          | Database connection | Test database URL                                                            |
| `TRUST_PROXY_HOPS`           | Startup             | Reverse-proxy hop count; security boundary, keep in env                      |
| `TZ`                         | Startup             | Process time zone                                                            |

## Moved in this slice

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
