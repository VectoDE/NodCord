# GitHub workflows

This folder documents the workflows under `.github/workflows/`.
Everything GitHub-specific lives in the `.github` folder: workflows,
composite actions, guard and release scripts, templates and configs.

## Strictness rule: warnings and errors fail the run

A workflow must never finish green while it emitted warnings or errors.
Concretely, in every workflow file:

- No `continue-on-error`, no `|| true`, no `|| echo`, no `set +e`.
  Exit codes are always propagated; a verified no-op (nothing to
  propose, release already exists, weekly guard reason) checks the
  state first, prints the reason, and never uses a `||` fallback.
- Explicit `shell: bash` defaults, so pipelines run with `pipefail`
  and a failing command anywhere in a pipe fails the step.
  Python warnings are errors (`PYTHONWARNINGS: error`).
- Lint runs with `--max-warnings=0`; tests fail when no tests are
  found; artifact uploads use `if-no-files-found: error`.
- Security scans fail from the lowest severity: dependency review,
  npm audit and Snyk all use the low threshold. A missing
  `SNYK_TOKEN` secret fails the Snyk job; a scan that did not run is
  never reported as passed. Configure the secret or remove the job.
- No quiet installs (`--quiet`, `-qq`) that hide installer warnings,
  and no dependency cache whose miss would emit a warning annotation.
- Every caller workflow ends with an annotation gate job
  (`.github/scripts/check-run-annotations.py`): it reads every job of
  the run through the API and fails when any job carries a notice,
  warning or failure annotation, or when a needed job did not succeed.
  Fix the cause of an annotation; never suppress it.
- `.github/scripts/check-workflow-strictness.py` runs in CI and fails
  when any of these patterns regresses into a workflow file.

Documented exceptions, each with its reason in the file:

- CodeQL matrix `fail-fast: false`: both languages always report, and
  a failure in either still fails the run.
- The exact actionlint ignore for the `cache-mode` key in the
  Scorecard workflow: actionlint up to 1.7.12 reports that key as
  unknown although GitHub Actions and the Scorecard example require
  it. Every other actionlint finding still fails.
- Scorecard declares no top-level `defaults` or `env` and no run steps
  in its analysis job, because the Scorecard publishing API rejects
  such workflows. Its annotation gate is a separate report job.
- `if: always()` on artifact report steps uploads diagnostics after a
  failure; the original failure still fails the job.
- Scorecard publish network errors (HTTP 408, 429, 5xx) stay warnings
  inside the Scorecard action itself; `fail_on_publish_error: true`
  fails the step when the API rejects the results.

## Modular layout: 18 workflow files, no duplicates

Three reusable workflows hold the shared logic exactly once; fifteen
caller workflows define triggers and call them or run their own jobs.
The temporary one-off release-chain workflow is removed; its logic
lives in the chain mode of `release.yml` until the chain is published,
then the chain mode is removed in a follow-up.

Reusable:

- `_reusable-node-checks.yml` - typecheck, lint, tests with MySQL and
  coverage, build, each as its own named job.
- `_reusable-guards.yml` - i18n parity, emoji guard, documentation
  links, version and changelog consistency, workflow lint plus the
  strictness guard, conventional pull request title.
- `_reusable-security.yml` - dependency review, npm audit, secret
  scan, Snyk.

Callers:

- `ci.yml` - push, pull request, manual. Gate job keeps the required
  check name `Typecheck, Tests, Build` and runs the annotation gate.
- `codeql.yml` - push, pull request, weekly, manual. Required check
  names `Analyze (javascript-typescript)` and `Analyze (actions)`.
- `security.yml` - pull request, weekly, manual; calls the security
  reusable workflow.
- `scorecard.yml` - push to main, weekly, branch protection change,
  manual; publishes results and uploads SARIF.
- `database.yml` - Prisma schema or migration changes: validate,
  migrate deploy on fresh MySQL, drift check with `--exit-code`.
- `banners.yml` - banner manifest changes and manual; generates and
  verifies all release banners, can open a pull request with them.
- `demo-screenshots.yml` - demo changes and manual; desktop and
  mobile screenshots as artifacts.
- `pages.yml` - demo changes on main and manual; build and deploy are
  separate jobs, the deployed URL is verified with retries and then
  fails if it never answers. The production domain is
  nodcord.uplytech.de.
- `release.yml` - SemVer tag push and manual single or chain mode;
  lint, typecheck, tests, build, tarball, SHA256, SBOM, provenance
  attestation, tag, notes and banner. No check-skipping input.
- `weekly-release.yml` - Mondays and manual; releases only when main
  has new release-worthy changes since the last release, otherwise it
  creates nothing and prints the reason. Dry-run mode plans only.
- `branch-cleanup.yml` - pull request closed, weekly, manual; deletes
  only provably merged branches, dry-run by default when manual.
- `issue-checklist-guard.yml` - issue closed, daily, manual; reopens
  closed issues with unchecked tasks, flags merged pull requests with
  unchecked tasks, and fails the run when it found a violation.
- `labeler.yml` - path-based pull request labels from
  `.github/labeler.yml`.
- `dependabot-auto-merge.yml` - auto-merge for Dependabot patch and
  minor updates only; major updates wait for a human decision.
- `maintenance.yml` - weekly stale marking (never closes) and the
  external documentation link check, which fails on broken links.

## Dependabot

`Dependabot Updates` is not a file in this repository; it is the
Dependabot service configured on GitHub, listed alongside the workflows
in the Actions API.
