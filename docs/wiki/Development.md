# Development

## Stack

TypeScript (strict), Express, discord.js, Prisma with MySQL, EJS, Jest, esbuild. Tooling: ESLint, Stylelint, Prettier.

## Setup

```sh
npm install
npx prisma generate
npx prisma db push
npm run dev
```

## Scripts

| Script                                         | Purpose                                |
| ---------------------------------------------- | -------------------------------------- |
| `npm run dev`                                  | nodemon with `nodemon.json`            |
| `npm run build`                                | compile to `dist/`                     |
| `npm run typecheck`                            | `tsc --noEmit` for app and Jest config |
| `npm test`                                     | all Jest projects                      |
| `npm run test:api` / `test:bot` / `test:views` | one project                            |
| `npm run lint`                                 | ESLint, Stylelint, Prettier            |
| `npm run format`                               | Prettier write                         |
| `npm run prisma:push`                          | sync schema to the database            |
| `npm run prisma:studio`                        | inspect data                           |

## Branches and commits

- `main` is the only long-lived branch and must stay green.
- Work happens on short-lived branches (`feat/…`, `fix/…`, `docs/…`) and lands through a pull request.
- Commits follow conventional prefixes (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`), one logical change per commit.
- Every pull request must pass typecheck, tests, build and CodeQL before merge.

## Schema changes

Committed migrations live in `prisma/migrations/`. After editing `prisma/schema.prisma`, create a migration with `npx prisma migrate dev`, then run `npx prisma generate`. `prisma db push` stays a local shortcut and must not replace a migration for a schema change that ships.

More: [CONTRIBUTING.md](https://github.com/VectoDE/NodCord/blob/main/CONTRIBUTING.md) and [`docs/process/contributing.md`](https://github.com/VectoDE/NodCord/blob/main/docs/process/contributing.md).
