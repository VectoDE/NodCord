#!/usr/bin/env python3
"""Check version consistency across package.json, changelog and releases.

- `package.json` version must be valid SemVer.
- `CHANGELOG.md` must have an `[Unreleased]` section and its newest
  released heading must not be newer than the package version.
- When a git range is given (`--range BASE..HEAD`) and user-facing code
  under `src/` changed, `CHANGELOG.md` must change in the same range,
  so every release can be cut from the changelog without archaeology.

Usage:
    python3 .github/scripts/check-version-consistency.py [--range BASE..HEAD]
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

SEMVER_RE = re.compile(r"^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$")
HEADING_RE = re.compile(r"^## \[([^\]]+)\]", re.MULTILINE)


def parse(version: str) -> tuple[int, int, int, str]:
    match = SEMVER_RE.match(version)
    if not match:
        raise ValueError(f"not a semantic version: {version!r}")
    return (
        int(match.group(1)),
        int(match.group(2)),
        int(match.group(3)),
        match.group(4) or "",
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--range", help="git range for the changelog rule")
    parser.add_argument("--root", type=Path, default=Path("."))
    args = parser.parse_args()
    root: Path = args.root
    problems: list[str] = []

    package = json.loads((root / "package.json").read_text(encoding="utf-8"))
    version = package["version"]
    try:
        package_key = parse(version)
    except ValueError as exc:
        print(f"ERROR: package.json {exc}", file=sys.stderr)
        return 1
    print(f"package.json version: {version}")

    changelog = (root / "CHANGELOG.md").read_text(encoding="utf-8")
    headings = HEADING_RE.findall(changelog)
    if not headings or headings[0] != "Unreleased":
        problems.append("CHANGELOG.md must start its releases with [Unreleased]")
    released = [h for h in headings if SEMVER_RE.match(h)]
    if released:
        newest = max(released, key=parse)
        if parse(newest) > package_key:
            problems.append(
                f"CHANGELOG newest release {newest} is newer than "
                f"package.json {version}"
            )
        print(f"CHANGELOG newest released heading: {newest}")

    if args.range:
        changed = subprocess.check_output(
            ["git", "diff", "--name-only", args.range], text=True
        ).splitlines()
        src_changed = [p for p in changed if p.startswith("src/")]
        if src_changed and "CHANGELOG.md" not in changed:
            problems.append(
                f"{len(src_changed)} file(s) under src/ changed without a "
                "CHANGELOG.md entry under [Unreleased]"
            )

    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        return 1
    print("Version and changelog are consistent.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
