# Configuration

NodCord is configured through environment variables. Copy `.env.example` to `.env` and fill in what you need.

## Groups

| Area               | Variables                                                                                                                                 |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Core runtime       | `NODE_ENV`, `TZ`, `SERVICE_NAME`, `API_VERSION`, `API_STATUS`                                                                             |
| Server and API     | `PORT`, `BASE_URL`, `API_HTTPS`, `API_BASE_URL`, `API_PORT`, `API_KEY`, `BOT_API_KEY`                                                     |
| Databases          | `DATABASE_URL`, `PROD_DATABASE_URL`, `DEV_DATABASE_URL`, `TEST_DATABASE_URL`, `STAGING_DATABASE_URL`, `DATABASE_STATUS`, `DISABLE_PRISMA` |
| Security           | `SESSION_SECRET`, `JWT_*`, `ACCESS_TOKEN_SECRET`, `COOKIE_DOMAIN`, `COOKIE_SECURE`, `CSRF_SECRET`                                         |
| Client             | `CLIENT_HTTPS`, `CLIENT_BASE_URL`, `CLIENT_PORT`, `CLIENT_TRUSTED_ORIGINS`                                                                |
| Reverse proxy      | `TRUST_PROXY_HOPS`                                                                                                                        |
| Discord bot        | `BOT_TOKEN`, `DISCORD_*`, `DEV_GUILD_ID`, `CLIENT_ID`, `OWNER_ID`                                                                         |
| Payments           | `STRIPE_*`                                                                                                                                |
| Mail, SMS, contact | `SMTP_*`, `CONTACT_EMAIL`, `CONTACT_SMTP_*`, `SMS_*`                                                                                      |
| Translation        | `LIBRETRANSLATE_URL`, `LIBRETRANSLATE_API_KEY`, optional `TRANSLATION_CONSENT_RETENTION_DAYS`                                             |

## Required in production

- `SESSION_SECRET`: at least 32 characters, no placeholder. NodCord refuses to start without a strong value. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `CLIENT_TRUSTED_ORIGINS`: extra origins allowed for credentialed CORS and CSRF, comma separated.
- `TRUST_PROXY_HOPS`: number of real proxies in front of the app (`2` for Cloudflare plus your own reverse proxy).

Missing `NODE_ENV` counts as production. Details for every variable are in `.env.example` and under `src/configs/`.
