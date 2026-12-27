# NodCord repository instructions

These instructions apply to every change in this repository.

## Language and text rules

- Code, comments, documentation, commit messages, issue and pull request
  texts are written in English.
- User-facing texts exist in English and German through the i18n catalogs
  in `src/i18n/`; both catalogs always carry the same keys.
- No emojis in comments, reviews, commit messages or code.
- No issue or pull request numbers in code texts, comments or
  documentation prose. Reference the tracker from the pull request body,
  not from the code.
- The production domain is `nodcord.uplytech.de`. Do not introduce other
  production hostnames.

## Configuration

- Dynamic configuration (limits, switches, texts that operators tune)
  lives in the database settings, not in environment variables or
  hardcoded values. Environment variables are only for secrets and
  infrastructure wiring such as `DATABASE_URL`.

## Discord bot

- Bot interactions use Discord Components V2.
- Dangerous or administrative commands check the invoking user's
  permission, the bot's permission, role hierarchy and self/owner
  protection, ask for explicit confirmation before destructive actions,
  and write an audit log entry.

## Quality gates

- Typecheck, lint, tests and build must pass; the CI gate job is named
  `Typecheck, Tests, Build`.
- Guard scripts live in `.github/scripts/` and run in the repository
  guards workflow: i18n catalog parity, emoji guard, documentation link
  check and version/changelog consistency.
- Every pull request updates `CHANGELOG.md` under `[Unreleased]` when the
  change is user-relevant and states its SemVer classification.
- Never commit secrets or credentials. Security findings are reported
  privately through the Security tab, never in a public issue.
