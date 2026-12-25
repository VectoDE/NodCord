# Discord bot

The bot runs inside the same process as the API and the client (`src/server.ts`) and uses discord.js.

## Commands

Slash commands are grouped under `src/bot/commands` (for example community, moderation, utility). Each command module exports its builder and an `execute` handler; deployment registers them with Discord (the `discordDevGuildId` database bot setting makes registration instant for a test guild).

## Events and interactions

Event modules live in `src/bot/events`: ready, guild member changes, message and interaction handling. Buttons and modals are handled through the interaction router.

## Shared services

The bot reuses `src/services` (translation, moderation, stripe, tickets, project management) and the same Prisma client as the API. This keeps bot and dashboard consistent.

## Configuration

- `DISCORD_BOT_TOKEN` (legacy name `BOT_TOKEN`) is the secret token required to log in; it stays in the environment.
- The `discordClientId` database bot setting identifies the application, and `discordDevGuildId` registers commands to one guild during development. Both are dynamic settings in the `bot_setting` table, not environment variables.
- The database `ownerId` bot setting identifies the operator for privileged flows; dynamic bot configuration lives in the database `bot_setting` table, environment variables are only for secrets and the database connection.
- API calls from the bot use the internal API key (`BOT_API_KEY`).

## `/translate` and consent

Translation is optional and only works against a self-hosted LibreTranslate server. Users must agree once before their first translation; `/translate-consent status|revoke` manages that. Details: [Translation-and-Privacy](Translation-and-Privacy).
