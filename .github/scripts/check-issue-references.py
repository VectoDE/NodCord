#!/usr/bin/env python3
"""Fail when issue or pull request numbers appear in repository texts.

Rule (owner directive of 2026-12-25): code comments, texts in code files,
documentation and the README must describe the decision or behaviour
themselves instead of pointing at a tracker number. References stay
allowed in GitHub issues, pull request descriptions and commit messages.

Historical provenance is exempt and documented here: the CHANGELOG and
the release notes and manifest under docs/releases/ record which change
shipped in which release, and applied Prisma migrations under
prisma/migrations/ are immutable because their checksum is verified.
Vendor and generated assets are exempt as third-party content.

Legitimate uses of the hash sign are not flagged: hex colours, HTML
entities, Discord channel mentions, URL fragments and anchors.

Usage:
    python3 .github/scripts/check-issue-references.py [root]
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

EXCLUDED_DIRS = {".git", "node_modules", "dist", "coverage", "reports", "uploads", "vendor", "fonts"}
EXCLUDED_PREFIXES = ("docs/releases/", "public/branding/", "pages/assets/", "prisma/migrations/")
EXCLUDED_FILES = {"CHANGELOG.md", "package-lock.json"}
TEXT_SUFFIXES = {
    ".ts", ".js", ".mjs", ".cjs", ".json", ".md", ".yml", ".yaml", ".py",
    ".sh", ".sql", ".prisma", ".ejs", ".html", ".css", ".txt",
}
REFERENCE_RE = re.compile(r"(?<![\w&/<.\-])#\d{1,4}(?![\w])")
COLOUR_CONTEXT_RE = re.compile(
    r"(color|background|border|fill|stroke|shadow|outline)[^;{}]*$", re.IGNORECASE
)


def is_colour(line: str, start: int, digits: str) -> bool:
    """All-digit hex colours such as a three-digit grey in a style rule."""
    if len(digits) not in (3, 4):
        return False
    return bool(COLOUR_CONTEXT_RE.search(line[:start]))


def check_file(path: Path, root: Path, problems: list[str]) -> None:
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except (UnicodeDecodeError, IsADirectoryError):
        return
    relative = path.relative_to(root).as_posix()
    for number, line in enumerate(lines, start=1):
        for match in REFERENCE_RE.finditer(line):
            if is_colour(line, match.start(), match.group(0)[1:]):
                continue
            problems.append(
                f"{relative}:{number}: tracker reference {match.group(0)!r} "
                f"in {line.strip()!r}; describe the decision instead"
            )


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    problems: list[str] = []
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(root).as_posix()
        if any(part in EXCLUDED_DIRS for part in path.relative_to(root).parts):
            continue
        if relative in EXCLUDED_FILES or relative.startswith(EXCLUDED_PREFIXES):
            continue
        if path.suffix not in TEXT_SUFFIXES and not path.name.startswith("."):
            continue
        check_file(path, root, problems)
    if problems:
        print("\n".join(problems))
        print(f"{len(problems)} tracker reference(s) found")
        return 1
    print("No issue or pull request numbers in repository texts.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
