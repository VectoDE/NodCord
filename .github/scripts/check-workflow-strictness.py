#!/usr/bin/env python3
"""Fail when a workflow could finish green despite warnings or errors.

Owner rule: warnings and errors fail the run; they are never swallowed.
This guard scans every workflow file, the composite actions and
package.json for the patterns that hide failures, so the rule cannot
silently regress:

- continue-on-error (any value),
- shell error swallowing: `|| true`, `|| echo`, `|| :`, `set +e`,
- warning or notice workflow commands emitted by our own steps,
- artifact uploads that tolerate missing files,
- quiet installs that hide installer warnings,
- severity thresholds above the lowest level in security scans,
- lint or test invocations that tolerate warnings or missing tests,
- a missing explicit bash shell (without it, pipelines lose pipefail),
- a caller workflow without the final annotation gate job.

Documented exceptions, each with its reason in the workflow file:
- CodeQL matrix `fail-fast: false`: both languages always report, and a
  failure in either still fails the run.
- The exact actionlint ignore for the `cache-mode` key: linters older
  than the key report a false positive; every other finding still fails.
- Scorecard has no top-level defaults or env (publishing restriction of
  the Scorecard API) and no run steps in its analysis job.
- `if: always()` on artifact report steps: the artifact is uploaded for
  diagnosis, and the original failure still fails the job.
- Verified no-op exits (nothing to propose, release already exists,
  weekly guard reasons) are not error swallowing: the state is checked
  first and the reason is printed. They must not use `||` fallbacks.

Usage:
    python3 .github/scripts/check-workflow-strictness.py [repo-root]
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

BANNED = [
    (re.compile(r"continue-on-error"), "continue-on-error hides failures"),
    (re.compile(r"\|\|\s*true\b"), "`|| true` swallows the exit code"),
    (re.compile(r"\|\|\s*echo\b"), "`|| echo` swallows the exit code"),
    (re.compile(r"\|\|\s*:\s*$"), "`|| :` swallows the exit code"),
    (re.compile(r"\bset\s+\+e\b"), "`set +e` disables fail-fast"),
    (re.compile(r"::warning"), "own steps must not emit warning annotations"),
    (re.compile(r"::notice"), "own steps must not emit notice annotations"),
    (
        re.compile(r"if-no-files-found:\s*(ignore|warn)"),
        "missing artifact files must fail (if-no-files-found: error)",
    ),
    (
        re.compile(r"pip install[^\n]*--quiet"),
        "quiet pip installs hide installer warnings",
    ),
    (
        re.compile(r"apt-get[^\n]*(-qq|>\s*/dev/null)"),
        "quiet apt installs hide installer warnings",
    ),
    (
        re.compile(r"fail-on-severity:\s*(moderate|high|critical)"),
        "dependency review must fail from low severity",
    ),
    (
        re.compile(r"--audit-level=(moderate|high|critical)"),
        "npm audit must fail from low severity",
    ),
    (
        re.compile(r"--severity-threshold=(medium|high|critical)"),
        "Snyk must fail from low severity",
    ),
    (
        re.compile(r"--passWithNoTests(?!=false)"),
        "tests must fail when no tests are found",
    ),
]

# Caller workflows: every one ends with the annotation gate. Reusable
# workflows are covered by their caller; scorecard uses a plain report
# job because of the Scorecard publishing restrictions.
CALLERS = [
    "banners.yml",
    "branch-cleanup.yml",
    "ci.yml",
    "codeql.yml",
    "database.yml",
    "demo-screenshots.yml",
    "discussions.yml",
    "dependabot-auto-merge.yml",
    "issue-checklist-guard.yml",
    "labeler.yml",
    "maintenance.yml",
    "pages.yml",
    "release.yml",
    "scorecard.yml",
    "security.yml",
    "weekly-release.yml",
    "wiki.yml",
]

# Workflows that may not declare top-level defaults or env.
NO_TOP_LEVEL_DEFAULTS = {"scorecard.yml"}


def main() -> int:
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()
    workflows_dir = root / ".github" / "workflows"
    problems: list[str] = []

    files = sorted(workflows_dir.glob("*.yml"))
    if not files:
        problems.append(f"no workflow files found under {workflows_dir}")

    for path in files:
        text = path.read_text(encoding="utf-8")
        for line_number, line in enumerate(text.splitlines(), start=1):
            stripped = line.strip()
            if stripped.startswith("#"):
                continue
            for pattern, reason in BANNED:
                if pattern.search(line):
                    problems.append(
                        f"{path.name}:{line_number}: {reason}: {stripped}"
                    )
        if path.name not in NO_TOP_LEVEL_DEFAULTS:
            if "shell: bash" not in text:
                problems.append(
                    f"{path.name}: no explicit `shell: bash` default, "
                    "so pipelines would lose pipefail"
                )
        if path.name in CALLERS and "check-run-annotations.py" not in text:
            problems.append(
                f"{path.name}: caller workflow without the final "
                "annotation gate job"
            )

    actions_dir = root / ".github" / "actions"
    for path in sorted(actions_dir.rglob("*.yml")):
        text = path.read_text(encoding="utf-8")
        for line_number, line in enumerate(text.splitlines(), start=1):
            if line.strip().startswith("#"):
                continue
            for pattern, reason in BANNED:
                if pattern.search(line):
                    problems.append(
                        f"{path.relative_to(root)}:{line_number}: "
                        f"{reason}: {line.strip()}"
                    )

    package_json = root / "package.json"
    if package_json.exists():
        text = package_json.read_text(encoding="utf-8")
        if re.search(r"--passWithNoTests(?!=false)", text):
            problems.append(
                "package.json: --passWithNoTests lets an empty test "
                "suite pass; remove it from the test script"
            )

    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        print(
            f"Workflow strictness guard failed: {len(problems)} problem(s).",
            file=sys.stderr,
        )
        return 1
    print(
        f"Workflow strictness guard clean: {len(files)} workflow files, "
        "no swallowed warnings or errors."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
