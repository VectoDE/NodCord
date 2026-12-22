# Architecture

NodCord is one TypeScript codebase with three entry points that share services and the database:

- **Express API** (`src/api`): REST endpoints, controllers, routers and shared CRUD policies. Cross-cutting concerns live in `src/middlewares`.
- **Discord bot** (`src/bot`): discord.js commands, events and interactions.
- **Dashboard client** (`src/client`): EJS views served on `CLIENT_PORT`.
- **Services** (`src/services`): business logic for both API and bot, including OAuth, payments, translation and logging.
- **Persistence** (`prisma/`): Prisma schema, generated client and seeds for MySQL.

`src/server.ts` starts API, bot and client together.

## Request flow

1. An HTTP request hits the Express server.
2. Router and middleware handle authentication, CSRF, rate limiting and validation.
3. A controller calls a service.
4. The service uses Prisma to read or write MySQL.
5. A typed response DTO goes back to the client.

The bot follows the same path for Discord events: handler → shared service → Prisma → Discord reply.

## Design goals

- A single source of truth for data used by API, bot and dashboard.
- Strong typing end to end (strict TypeScript).
- Security-relevant checks centralised in middleware and shared policies.

Deeper material: [`docs/overview/architecture.md`](https://github.com/VectoDE/NodCord/blob/main/docs/overview/architecture.md) and [`docs/meta/folder-structure.md`](https://github.com/VectoDE/NodCord/blob/main/docs/meta/folder-structure.md).
