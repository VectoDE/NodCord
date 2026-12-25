# The .github folder

Everything GitHub-specific for NodCord lives in this folder and is wired
from here. If a file only makes sense on GitHub, it belongs here, not in
the repository root.

| Path | What it does |
| --- | --- |
| `workflows/` | All GitHub Actions workflows: three reusable building blocks (`_reusable-*.yml`) and thin callers for CI, CodeQL, security scans, Scorecard, database checks, Pages, demo screenshots, release banners, releases, weekly releases, Dependabot auto-merge, labeler, branch cleanup, the issue checklist guard and maintenance. No duplicate workflows, no temporary one-off workflows. |
| `actions/setup-node/` | Composite action that installs Node from `package.json` engines and runs `npm ci` without install scripts, shared by the workflows. |
| `scripts/` | Guard and release scripts that only run in GitHub automation: i18n catalog parity, emoji guard, documentation link check, version/changelog consistency, workflow strictness and run annotation gates, weekly release planning and release banner generation. Wired as `check:*`, `banner:*` and `release:weekly-plan` in `package.json`. |
| `ISSUE_TEMPLATE/` | Issue forms (bug report, feature request, documentation) plus `config.yml` contact links. Blank issues are disabled. |
| `DISCUSSION_TEMPLATE/` | Discussion forms for Q&A, Ideas and Announcements. The file names must match discussion category slugs in the repository settings. |
| `pull_request_template.md` | The pull request template with plan, result, tests and checklist. |
| `CODEOWNERS` | Default review owner for every path. |
| `dependabot.yml` | Weekly Dependabot updates for npm and GitHub Actions, grouped, labelled, with conventional commit prefixes. |
| `labeler.yml` | Path-based pull request labels for the labeler workflow. Labels must exist in the repository. |
| `release.yml` | Release notes categories and exclusions for generated release notes. |
| `FUNDING.yml` | Sponsor links shown on the repository page. |
| `codeql/codeql-config.yml` | CodeQL configuration (vendor paths ignored), referenced by the CodeQL workflow. |
| `muse-instructions.md` | Repository-wide instructions for AI coding assistants on GitHub. |
| `instructions/` | Path-specific AI instructions (`applyTo` frontmatter). |

Community health files (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`,
`SECURITY.md`, `SUPPORT.md`) currently live in the repository root, where
GitHub also reads them; moving them here is an owner decision because many
documents link to the root paths.

The production domain referenced from this folder is
`nodcord.uplytech.de`.
