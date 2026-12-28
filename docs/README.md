# NodCord documentation index

Every document in this repository is reachable from this index. If a new
document is added, link it here in the same change so nothing is orphaned.
The project overview, installation and configuration live in the
[repository README](../README.md).

## How the parts connect

- One process starts everything: `src/server.ts` starts the API
  (`src/api/`), the web client and dashboard (`src/client/`) and the
  Discord bot (`src/bot/`). `npm start` builds and launches
  `dist/src/server.js`; the PM2 helpers in [`scripts/`](../scripts/README.md)
  wrap the same entry point.
- The database is MySQL through Prisma: schema in
  `prisma/schema.prisma`, committed migrations in `prisma/migrations/`,
  seeds in `prisma/seeds/`, CLI wiring in `prisma.config.ts`. Dynamic,
  non-secret configuration lives in the `bot_setting` table and is edited
  through the bot setup command and the `/dashboard/setup` panel; see
  [Components V2 and setup](reference/components-v2-and-setup.md) and the
  [configuration inventory](reference/configuration-inventory.md).
- User-facing text is bilingual (English default, German available) from
  the catalogs in `src/i18n/catalogs/`; see
  [Internationalization](guides/internationalization.md).
- The REST API is described by [OpenAPI](openapi.yml), served behind
  authentication at `/api/v1/docs`; access rules per resource are in
  [API access control](reference/api-access-control.md).
- The static Pages demo in [`pages/`](../pages/README.md) is published by
  the Pages workflow; automation is documented in
  [GitHub workflows](github-workflows/README.md).

## Guides

- [Installation](guides/installation.md)
- [FAQ](guides/faq.md)
- [Support](guides/support.md)
- [Internationalization](guides/internationalization.md)
- [Client assets](guides/client-assets.md)
- [Reverse proxy](guides/reverse-proxy.md)
- [Translation and privacy](guides/translation-privacy.md)

## Overview and meta

- [Architecture](overview/architecture.md)
- [Folder structure](meta/folder-structure.md)

## Reference

- [API access control](reference/api-access-control.md)
- [Bot commands](reference/bot-commands.md)
- [Components V2 and setup](reference/components-v2-and-setup.md)
- [Configuration inventory](reference/configuration-inventory.md)
- [Canonical addresses](reference/canonical-addresses.md)
- [Dependency advisories](reference/dependency-advisories.md)
- [Documentation](reference/documentation.md)
- [Rate limiting](reference/rate-limiting.md)
- [Follow-up notes](reference/owner-follow-up-steps.md)
- [OpenAPI specification](openapi.yml)

## Process

- [Contributing](process/contributing.md)
- [Changelog process](process/changelog.md)
- [Release process](process/release.md)
- [Repository changelog](../CHANGELOG.md)
- [Releasing](../RELEASING.md)
- [Security policy](../SECURITY.md)
- [Code of conduct](../CODE_OF_CONDUCT.md)
- [Contributing guide](../CONTRIBUTING.md)

## Planning

- [Roadmap](planning/roadmap.md)
- [Todo](planning/todo.md)
- [Detailed todo](planning/detailed-todo.md)

## Releases

- [Release chain](releases/README.md) - notes drafts, manifest and banners
  for the complete version chain
- [Release banners](releases/banners/README.md)

## Automation

- [GitHub workflows](github-workflows/README.md) - CI, CodeQL, Scorecard,
  branch cleanup, checklist guard, Pages and release workflows, plus
  Dependabot

## Wiki pages

The pages in `docs/wiki/` are the source text for the GitHub Wiki. They
use extensionless wiki links (for example `Home`, `Installation`), which
resolve inside the GitHub Wiki but not in the repository file view. Until
the sync route between this directory and the Wiki is automated, treat
this directory as the editable source and mirror changes to the Wiki.

- [Home](wiki/Home.md)
- [Installation](wiki/Installation.md)
- [Configuration](wiki/Configuration.md)
- [Architecture](wiki/Architecture.md)
- [API](wiki/API.md)
- [Discord bot](wiki/Discord-Bot.md)
- [Web client](wiki/Web-Client.md)
- [Translation and privacy](wiki/Translation-and-Privacy.md)
- [Deployment and operations](wiki/Deployment-and-Operations.md)
- [Development](wiki/Development.md)
- [Testing and quality](wiki/Testing-and-Quality.md)
- [Security](wiki/Security.md)
- [FAQ](wiki/FAQ.md)
- [Contributing](wiki/Contributing.md)
