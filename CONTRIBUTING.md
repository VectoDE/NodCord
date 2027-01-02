# Contributing to NodCord

Thank you for your interest in improving NodCord! This document explains the most important workflows for contributing to our TypeScript/Prisma codebase.

## Core Principles

- **TypeScript first:** New modules and changes are implemented in TypeScript. Enable strict compiler options (`noImplicitOverride`, `noUncheckedIndexedAccess`, …) and share common types through `src/types/`.
- **Prisma + MySQL:** Use the Prisma Client for all database access. Avoid direct MySQL queries or Mongoose models; replace them gradually where they still exist.
- **Separation of concerns:** API, bot, and client share services. Encapsulate reusable logic instead of duplicating it.

## Language Standard

English is the project standard: code, identifiers, comments, commit
messages, error and log messages, and technical documentation are written
in English. German is used only for text content (user-facing strings,
user documentation, content such as the changelog).

NodCord itself is bilingual (English/German) and prepared for further
languages. User-facing strings belong in the message catalogs under
`src/i18n/catalogs/` and are referenced by typed keys — never hard-coded
in bot commands, views, or routers. See
[docs/guides/internationalization.md](./docs/guides/internationalization.md)
for locale resolution, the language choice, and how to add messages or a
new language.

## Writing About Decisions

Code comments, texts in code files, documentation and the README describe
the decision or behaviour themselves. They must not contain issue or pull
request numbers as cross-references; those belong in GitHub issues, pull
request descriptions and commit messages. Historical provenance stays in
the CHANGELOG and the release notes, and applied Prisma migrations are
immutable. A guard test and `npm run check:issue-refs`
(`.github/scripts/check-issue-references.py`) enforce the rule in CI. Decorative
emojis do not belong in comments or commit messages; use real graphics
and icons instead.

## Development Workflow

1. **Choose or open an issue:** Describe the problem or feature briefly and note whether Prisma schema changes are required.
2. **Create a branch:** `git checkout -b feature/my-topic`
3. **Prepare the environment:**
   - `npm install`
   - `npx prisma generate`
   - Provide a local MySQL database and populate `.env` with `DATABASE_URL`
4. **Implement your changes:**
   - Create TypeScript files with clear interfaces.
   - For schema changes edit `prisma/schema.prisma` and sync with `npm run prisma:push` (`prisma db push`). No migrations are committed yet.
   - Update seeds in `prisma/seeds/`.
5. **Run tests and checks:**
   - `npm run lint && npm run typecheck` (style and static analysis)
   - `npm run build` (ensures the TypeScript compiler passes)
   - `npm test` or a focused run via `npm run test:api|bot|views`
   - `npm run test:coverage` for changes to core logic or services
   - `npm run prisma:push` against a test database after schema changes
6. **Open a pull request:**
   - Summarize your changes, migration steps, and new environment variables.
   - Reference relevant documents in `docs/` (e.g. updated architecture or installation guides).

## Style & Quality Guidelines

- Use Prettier (`npm run format`) for consistent formatting.
- Use real graphics, icons and clean typography instead of decorative
  emojis: the README banner (`public/branding/nodcord-banner.svg`) and
  the branding assets, Bootstrap Icons in the dashboard views, and
  avatar/server thumbnails in bot cards. No emojis in code comments,
  issue/PR comments, reviews or commit messages; status is plain text
  (On/Off, Earned/Locked, OK/Failed, Hit/Miss) and bars use block
  characters. The only remaining emojis are functional Discord symbols
  where the emoji is the interface mechanism itself (allowlist):
  poll reactions (`poll.community.ts`), the giveaway entry reaction
  (`giveaway.community.ts`), suggestion votes (`suggest.community.ts`),
  would-you-rather and meme-war vote reactions
  (`wouldyourather.game.ts`, `memeWar.game.ts`), the counting
  confirmation reaction (`messageCreate.event.ts`), the Connect Four
  board symbols (`guildFeatures.service.ts`) and the English/German
  catalog texts that name those reactions and board symbols
  (`src/i18n/catalogs/en.ts`, `src/i18n/catalogs/de.ts`).
  `.github/scripts/check-emoji-guard.py` (`npm run check:emoji`) scans
  every tracked text file against that per-file, per-character
  allowlist, never allows emojis in comment lines, and also checks
  commit messages; its Jest mirror (`src/__tests__/emojiGuard.test.ts`)
  runs the tree scan in CI.
- Write descriptive commit messages in the imperative.
- Document new services or data models in the relevant files under `docs/reference/` or `docs/overview/`.

## Security & Privacy

If you find a security issue, report it confidentially as described in [SECURITY.md](./SECURITY.md). Never expose secrets or production database connections in pull requests.

## Questions

If you are unsure about anything, reach out to the maintainer team via [tim.hauke@hauknetz.de](mailto:tim.hauke@hauknetz.de) or Discord (`vecto.`). We are happy to support you!
