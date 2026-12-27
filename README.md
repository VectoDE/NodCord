# NodCord

![NodCord Banner](./public/branding/nodcord-banner.svg)

[![CI](https://img.shields.io/github/actions/workflow/status/VectoDE/NodCord/ci.yml?branch=main&label=CI&style=flat-square)](https://github.com/VectoDE/NodCord/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/github/actions/workflow/status/VectoDE/NodCord/ci.yml?branch=main&label=tests&style=flat-square)](https://github.com/VectoDE/NodCord/actions/workflows/ci.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/VectoDE/NodCord/codeql.yml?branch=main&label=CodeQL&style=flat-square)](https://github.com/VectoDE/NodCord/actions/workflows/codeql.yml)
[![Scorecard](https://img.shields.io/github/actions/workflow/status/VectoDE/NodCord/scorecard.yml?branch=main&label=Scorecard&style=flat-square)](https://github.com/VectoDE/NodCord/actions/workflows/scorecard.yml)
[![Snyk](https://img.shields.io/badge/Snyk-monitored-4C4A73?style=flat-square&logo=snyk&logoColor=white)](https://app.snyk.io/org/vectode)
[![Release](https://img.shields.io/github/v/release/VectoDE/NodCord?label=release&style=flat-square)](https://github.com/VectoDE/NodCord/releases)
[![Version](https://img.shields.io/github/package-json/v/VectoDE/NodCord?label=version&style=flat-square)](https://github.com/VectoDE/NodCord/blob/main/package.json)
[![License: BSD-3-Clause](https://img.shields.io/github/license/VectoDE/NodCord?label=license&style=flat-square)](./LICENSE)
[![Node.js 24.22.1](https://img.shields.io/badge/node-24.22.1-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/github/package-json/dependency-version/VectoDE/NodCord/dev/typescript?label=TypeScript&style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![discord.js](https://img.shields.io/github/package-json/dependency-version/VectoDE/NodCord/discord.js?label=discord.js&style=flat-square&logo=discord&logoColor=white)](https://discord.js.org/)
[![Demo](https://img.shields.io/github/actions/workflow/status/VectoDE/NodCord/pages.yml?branch=main&label=demo&style=flat-square)](https://vectode.github.io/NodCord/)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-35C5E3?style=flat-square)](./CONTRIBUTING.md)

NodCord is a **TypeScript** service platform for Discord automation. The REST API is powered by Express.js, the integrated bot uses discord.js, and all persistence is handled through **Prisma** with a MySQL database. The goal is to provide a unified codebase so that the API, bot, and supporting tools all operate on the same data sources.

> The application is currently migrating from older JavaScript/Mongoose components. New contributions should follow the TypeScript/Prisma stack described here.

**Demo:** A static showcase page (no live backend, mock data is labelled as such) lives in [`pages/`](./pages); it is published with GitHub Pages at <https://vectode.github.io/NodCord/>.

## Table of Contents

- [Features](#features)
- [Technologies](#technologies)
- [Installation](#installation)
- [Usage](#usage)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Database & Prisma](#database--prisma)
- [Configuration](#configuration)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## Features

- REST API with a TypeScript controller layer and strongly typed responses
- Discord bot that shares services and database access through Prisma
- MySQL as the central data source (run locally via Docker or use a hosted instance)
- Bilingual user interface (English default, German available, further languages prepared): language choice via `?lang=en|de`, cookie, `Accept-Language`, or the database `defaultLocale` bot setting, with English fallback — see [Internationalization](./docs/guides/internationalization.md)
- Modular structure (API, bot, client, Prisma seeds, scripts) for easy extensions
- Extensive project and migration documentation inside the `docs/` directory
- Enterprise-ready test layout (API, bot, and EJS views) including coverage reports and JUnit output

## Technologies

| Area       | Stack                                                                                    |
| ---------- | ---------------------------------------------------------------------------------------- |
| Runtime    | Node.js 24.22.1 (npm >=11.6.2)                                                           |
| Language   | TypeScript (strict mode)                                                                 |
| Framework  | Express.js                                                                               |
| Database   | MySQL 8.x or compatible (MariaDB ≥ 10.6 verified)                                        |
| ORM/Client | Prisma                                                                                   |
| Discord    | discord.js                                                                               |
| Tooling    | nodemon, esbuild, Jest (multi-project), Supertest, Testing Library, Prettier, Prisma CLI |

## Installation

### Requirements

- Node.js **24.22.1** and npm **>=11.6.2** (as declared in `engines` in `package.json`; `.nvmrc` matches)
- Running MySQL instance (e.g. Docker: `docker run --name nodcord-mysql -e MYSQL_ROOT_PASSWORD=secret -p 3306:3306 -d mysql:8`)
- Git

### Steps

1. Clone the repository:
   ```bash
   git clone https://github.com/vectode/NodCord.git
   ```
2. Enter the project directory:
   ```bash
   cd NodCord
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Generate the Prisma Client (writes the generated client to `src/generated/prisma` based on the schema; also runs automatically after `npm install`):
   ```bash
   npx prisma generate
   ```
5. Create the schema in your MySQL database. Committed migrations live in `prisma/migrations/`; apply them with `prisma migrate deploy` (`npm run prisma:migrate`), or sync the schema directly during development:
   ```bash
   npm run prisma:migrate
   # or, for a development database without migration history:
   npx prisma db push
   ```
6. Start the development server:
   ```bash
   npm run dev
   ```

## Usage

Key npm scripts:

```json
{
  "dev": "nodemon --config nodemon.json",
  "build": "node scripts/build.mjs",
  "start": "node --import ./scripts/register-alias-loader.mjs dist/src/server.js",
  "test": "jest --config jest.config.cjs",
  "test:api": "jest --config jest.config.cjs --selectProjects api",
  "test:bot": "jest --config jest.config.cjs --selectProjects bot",
  "test:views": "jest --config jest.config.cjs --selectProjects views",
  "test:coverage": "jest --config jest.config.cjs --coverage",
  "test:ci": "npm run lint && npm run typecheck && npm run test:coverage",
  "prisma:push": "prisma db push",
  "prisma:migrate": "prisma migrate deploy",
  "prisma:studio": "prisma studio"
}
```

- `npm run dev` starts the server with nodemon (configuration in `nodemon.json`, watches `src` and `prisma`).
- `npm run build` runs `scripts/build.mjs` (esbuild) and creates a `dist/` directory with the compiled JS output.
- `npm start` runs the build first (`prestart`) and then launches `dist/src/server.js`.
- `npm test` executes all Jest projects (API, bot, views) together.
- `npm run test:api|bot|views` enables focused test runs per responsibility.
- `npm run test:coverage` produces combined coverage reports (`text`, `lcov`, `cobertura`).
- `npm run test:ci` chains linting, type checking, and coverage for CI/CD pipelines.
- `npm run prisma:push` syncs the schema to the configured database (`prisma db push`).
- `npm run prisma:migrate` runs `prisma migrate deploy` and applies the committed migrations in `prisma/migrations/`.
- `npm run prisma:studio` opens the Prisma Studio UI for data inspection.

## Testing & Quality Assurance

The test landscape is based on a Jest multi-project configuration:

- **API**: Runs in the Node test environment and uses `supertest`/`nock` to validate REST endpoints and external integrations.
- **Bot**: Uses the Node environment so Discord-specific services can be tested in isolation through mocks.
- **Views**: Runs in the `jsdom` environment and relies on `@testing-library/jest-dom` to verify EJS templates and client-adjacent logic.

All projects share `jest.setup.ts`, which enables `jest-extended` and unifies the runtime environment. Test results are also exported as a JUnit file at `reports/junit/jest-junit.xml`, and coverage reports are collected inside `coverage/`.

> Run `npm run test:watch -- --selectProjects api` to start any area in watch mode.

## Database & Prisma

The Prisma schema lives at [`prisma/schema.prisma`](./prisma/schema.prisma). It defines all models (e.g. users, roles, projects) and describes relations plus constraints for MySQL. Additional tips:

- Copy `.env.example` to `.env` and set `DATABASE_URL`, e.g. `mysql://user:password@localhost:3306/nodcord`. The example value in `.env.example` points to PostgreSQL, the schema targets MySQL.
- Apply the committed migrations in `prisma/migrations/` with `npm run prisma:migrate` (`prisma migrate deploy`), or sync the schema directly to a development database with `npx prisma db push` (`npm run prisma:push`).
- Seed files live in `prisma/seeds/` (`rolesSeed.ts`, `usersSeed.ts`, `botSettingsSeed.ts`). `npm run prisma:seed` runs all three in that order through the seed entry configured in `prisma.config.ts`; every seed is idempotent and never overwrites existing records or operator-changed bot settings.

## Configuration

1. Copy `.env.example` to `.env` in the project root (or populate the version provided by your secrets management system). Environment variables are only for secrets, the database connection and startup/security-boundary values.
2. Provide the variables required from the following categories:
   - **Core runtime:** `NODE_ENV`, `TZ`
   - **Server & API:** `PORT`, `BASE_URL`, `API_HTTPS`, `API_BASE_URL`, `API_PORT`, `API_KEY`, `BOT_API_KEY`, `API_KEY_PEPPER`
   - **Databases:** `DATABASE_URL`, `DATABASE_URL_TEST` (integration tests and CI), `DISABLE_PRISMA`
   - **Security:** `SESSION_SECRET`, JWT signing keys/secrets (the algorithm is the `jwtAlgorithm` database setting), `ACCESS_TOKEN_SECRET`, `CSRF_SECRET` (token cookie flags are the `cookieDomain`/`cookieSecure` database settings)
   - **Client routing:** `CLIENT_HTTPS`, `CLIENT_BASE_URL`, `CLIENT_PORT`, `CLIENT_TRUSTED_ORIGINS`
   - **Reverse proxy:** `TRUST_PROXY_HOPS` (production: `2` for Cloudflare plus your own reverse proxy)
   - **Discord & bot:** `BOT_TOKEN`/`DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_SECRET` (the client/dev-guild/report-channel IDs are database bot settings)
   - **Payments:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (redirect URLs are database bot settings)
   - **Mail, SMS & contact:** `SMTP_PASS`, `CONTACT_SMTP_PASS`, `SMS_API_KEY`, `SMS_API_SECRET` (hosts/users/limits are database bot settings)
   - **Seeds:** seed passwords only (seed identities are fixed code defaults)
   - **Further:** `PUBLIC_AI_API_KEY` (provider/model/endpoint/timeout are database bot settings)
   - **Translation (`/translate`):** the base URL is the database bot setting `libretranslateUrl`; only `LIBRETRANSLATE_API_KEY` stays in the environment. Only a self-hosted LibreTranslate server is accepted (https, or http on localhost/private networks/a Docker service name); public instances are refused and an empty URL keeps the command off. Users must agree once before their first translation and can withdraw with `/translate-consent revoke`. Operator duties and a sample privacy notice: [`docs/guides/translation-privacy.md`](./docs/guides/translation-privacy.md).
3. Dynamic, non-secret configuration (settings, limits, texts, feature flags) lives in the database table `bot_setting`, is seeded with documented defaults and is changeable at runtime; see [`docs/reference/configuration-inventory.md`](./docs/reference/configuration-inventory.md).

### Required in production

- `SESSION_SECRET` is mandatory: at least 32 characters and not a placeholder such as `change_me`. If it is missing or weak, NodCord refuses to start before the API, the bot or the client come up. Only `NODE_ENV=development` or `NODE_ENV=test` fall back to a random, non-persistent secret. For this check a missing `NODE_ENV` counts as production. Generate a value with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `CLIENT_TRUSTED_ORIGINS` is a comma-separated list of extra origins (for example `https://app.example.com,https://admin.example.com`) that may send credentialed CORS requests and pass the CSRF origin check. The client's own origin and `CLIENT_BASE_URL` (when it is a full URL) are always allowed, so leave it empty if you serve everything from one origin.
- `TRUST_PROXY_HOPS` must match the real number of proxies in front of the app. Behind Cloudflare and your own reverse proxy that is `2`, and your proxy must only accept connections from Cloudflare's IP ranges. See [Running behind Cloudflare and a reverse proxy](./docs/guides/reverse-proxy.md).

Further explanations live in the module-specific files under `src/configs/` and in the reference documentation under `docs/`.

## Documentation

Detailed architecture notes, installation guides, roadmaps, and process descriptions live inside [`docs/`](./docs). The complete index of every document is [`docs/README.md`](./docs/README.md). Key entry points:

- [`docs/guides/`](./docs/guides) – Installation, FAQ, support, and translation privacy guides
- [`docs/guides/internationalization.md`](./docs/guides/internationalization.md) – Language standard (English default, German user-facing text) and i18n catalogs
- [`docs/overview/`](./docs/overview) – Architecture, components, and data flows
- [`docs/planning/`](./docs/planning) – Migration plans toward full Prisma adoption
- [`docs/reference/`](./docs/reference) – Technical references and workflows
- [`docs/process/`](./docs/process) – Contributing, release, and change management

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening pull requests. It covers the branch strategy, TypeScript coding guidelines, and how to keep the Prisma schema in sync (committed migrations in `prisma/migrations/`, applied with `prisma migrate deploy`).

## Security

Security-relevant information can be found in [SECURITY.md](./SECURITY.md). Report vulnerabilities confidentially so that we can secure the MySQL/Prisma infrastructure quickly.

## License

This project is licensed under the BSD 3-Clause License. See the [LICENSE](./LICENSE) file for details.
