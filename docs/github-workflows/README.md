# GitHub workflows

This folder documents the workflows under `.github/workflows/`.
The list below mirrors `gh api repos/VectoDE/NodCord/actions/workflows`.

## Active workflows

### `ci.yml` - CI

Runs on every push to `main` and every pull request against `main`
(plus manual `workflow_dispatch`). One job, `Typecheck, Tests, Build`:

- installs dependencies with `npm ci` (install scripts disabled),
- generates the Prisma client and prepares a MySQL service database,
- runs typecheck, lint, Jest tests and the production build.

### `codeql.yml` - CodeQL

Runs on push to `main`, on pull requests against `main` and weekly
(Wednesday 12:45 UTC). Analyzes `javascript-typescript` and the workflow
files (`actions`) with the `security-extended` query suite and uploads the
results to code scanning.

### `branch-cleanup.yml` - Branch Cleanup

Runs when a pull request closes, weekly (Monday 05:43 UTC) and manually.
Deletes a branch only with proof that it was merged: a merged pull request
from that branch in this repo whose head SHA still equals the branch tip.
It never deletes `main`, the default branch, protected branches, branches
with an open pull request, or unmerged branches. The manual run defaults
to `dry_run: true`. "Automatically delete head branches" is enabled in the
repository settings as well.

### `issue-checklist-guard.yml` - Issue Checklist Guard

Runs when an issue is closed, daily, and manually. Rule: no closed issue
may contain unchecked task-list items. The guard reopens such an issue
with a comment listing the open items. Pull requests are ignored, and
checkboxes inside fenced code blocks are not counted as tasks.

### `scorecard.yml` - Scorecard supply-chain security

Runs on push to `main`, weekly and manually. Runs OpenSSF Scorecard
checks for the repository supply chain.

### `pages.yml` - Deploy GitHub Pages

Runs on push to `main` when `pages/**` changes, and manually. Deploys
the static demo under `pages/` to GitHub Pages.

### `release.yml` - Release

Runs on tag push. Builds the npm artefact and creates the GitHub
release for the tag. The automated chain mode for the complete
0.1.0-0.9.9 plus 1.0.0-beta.1 release chain is prepared and tracked
in #225/#195; it is not active on `main` yet.

## Prepared automation (not active yet)

The following workflow files are prepared and validated for #225 and
are applied through the browser route, because workflow files cannot
be pushed through the GitHub App connector: revised `ci.yml`,
`release.yml` (tag, notes, banner, lint, SHA256 checksum, prerelease
flag, idempotent retry, chain mode), `pages.yml` (pinned actions),
`codeql.yml` (manual trigger), `scorecard.yml` (SARIF upload) and
`issue-checklist-guard.yml` (snapshot fix plus merged-PR sweep), plus
new `security.yml` (dependency review, npm audit, gitleaks),
`quality-guards.yml` (i18n, emoji, doc links, version/changelog,
workflow YAML), `banners.yml` (generate and check all 91 release
banners, open a pull request with the PNGs),
`dependabot-auto-merge.yml` (patch/minor only, never major),
`labeler.yml`, `stale.yml` (marks only, never closes),
`database.yml` (schema validate, migrate deploy, drift check) and
`demo-screenshots.yml` and `weekly-release.yml` (weekly automatic
release when main has new changes since the last release, otherwise
no release; semantic versioning, tag, English notes from the real
changes, banner with version and title; dry-run verification first).
`branch-cleanup.yml` stays unchanged. After
that merge there are 16 workflows; this list is updated to match in
the same pull request. The guard scripts these workflows call are
already on `main` (`.github/scripts/check-i18n-catalogs.py`,
`.github/scripts/check-emoji-guard.py`, `.github/scripts/check-doc-links.py`,
`.github/scripts/check-version-consistency.py` and
`.github/scripts/weekly-release.py`, wired as `check:i18n`, `check:emoji`,
`check:links`, `check:version` and `release:weekly-plan` in
`package.json`).

## Dependabot

`Dependabot Updates` is not a file in this repository; it is the
Dependabot service configured on GitHub, listed alongside the workflows
in the Actions API.
