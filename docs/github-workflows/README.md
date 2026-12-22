# GitHub workflows

This folder documents the workflows under `.github/workflows/`.
The list below mirrors `gh api repos/VectoDE/NodCord/actions/workflows`.

## Active workflows

### `ci.yml` - CI

Runs on every push to `main` and every pull request against `main`
(plus manual `workflow_dispatch`). One job, `Typecheck, Tests, Build`:

- installs dependencies with `npm ci` (install scripts disabled),
- generates the Prisma client and prepares a MySQL service database,
- runs typecheck, Jest tests and the production build.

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

## Dependabot

`Dependabot Updates` is not a file in this repository; it is the
Dependabot service configured on GitHub, listed alongside the workflows
in the Actions API.
