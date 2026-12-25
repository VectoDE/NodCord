# Configuration

NodCord keeps secrets, the database connection and startup values in environment variables; dynamic, non-secret configuration lives in the database table `bot_setting` and is changeable at runtime (see `docs/reference/configuration-inventory.md`). Copy `.env.example` to `.env` and fill in what you need.

## Groups

| Area               | Variables                                                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core runtime       | `NODE_ENV`, `TZ` (status/version labels are database bot settings)                                                                                              |
| Server and API     | `PORT`, `BASE_URL`, `API_HTTPS`, `API_BASE_URL`, `API_PORT`, `API_KEY`, `BOT_API_KEY`                                                                           |
| Databases          | `DATABASE_URL`, `PROD_DATABASE_URL`, `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`, `DATABASE_URL_TEST` (integration tests), `DISABLE_PRISMA` |
| Security           | `SESSION_SECRET`, `JWT_*`, `ACCESS_TOKEN_SECRET`, `COOKIE_DOMAIN`, `COOKIE_SECURE`, `CSRF_SECRET`                                                               |
| Client             | `CLIENT_HTTPS`, `CLIENT_BASE_URL`, `CLIENT_PORT`, `CLIENT_TRUSTED_ORIGINS`                                                                                      |
| Reverse proxy      | `TRUST_PROXY_HOPS`                                                                                                                                              |
| Discord bot        | `BOT_TOKEN`/`DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_SECRET` (IDs are database bot settings)                                                                        |
| Payments           | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (redirect URLs are database bot settings)                                                                          |
| Mail, SMS, contact | `SMTP_PASS`, `CONTACT_SMTP_PASS`, `SMS_API_KEY`, `SMS_API_SECRET` (hosts/users are database bot settings)                                                       |
| Translation        | `LIBRETRANSLATE_API_KEY`, optional `TRANSLATION_CONSENT_RETENTION_DAYS` (base URL is the `libretranslateUrl` database bot setting)                              |

## Required in production

- `SESSION_SECRET`: at least 32 characters, no placeholder. NodCord refuses to start without a strong value. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `CLIENT_TRUSTED_ORIGINS`: extra origins allowed for credentialed CORS and CSRF, comma separated.
- `TRUST_PROXY_HOPS`: number of real proxies in front of the app (`2` for Cloudflare plus your own reverse proxy).

Missing `NODE_ENV` counts as production. Details for every variable are in `.env.example` and under `src/configs/`.
