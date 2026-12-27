#!/usr/bin/env python3
"""Check that internal Markdown links point at files that exist.

External URLs are deliberately out of scope here (they need network and
flake); this guard is deterministic and offline: every relative link or
image target in the repository's Markdown files must resolve to an
existing file or directory. Anchor-only links (`#section`) are skipped,
anchors on file links are stripped before resolving.

Usage:
    python3 .github/scripts/check-doc-links.py [--root .]

Exit code 0 means no broken internal links.
"""

from __future__ import annotations

import argparse
import re
import sys
import urllib.parse
from pathlib import Path

LINK_RE = re.compile(r"!?\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
SKIP_PREFIXES = ("http://", "https://", "mailto:", "#", "data:")
SKIP_DIRS = {"node_modules", "dist", ".git"}
# Wiki pages generated during the wiki sync instead of stored in
# docs/wiki/: the Changelog page is built from CHANGELOG.md by
# .github/scripts/sync-wiki.py, so links to it resolve in the wiki
# even though no Changelog.md exists in the repository.
GENERATED_WIKI_PAGES = {"Changelog", "Changelog.md"}


def markdown_files(root: Path) -> list[Path]:
    files = []
    for path in sorted(root.rglob("*.md")):
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        files.append(path)
    return files


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--root", type=Path, default=Path("."))
    args = parser.parse_args()
    root: Path = args.root

    problems: list[str] = []
    checked = 0
    files = markdown_files(root)
    for path in files:
        text = path.read_text(encoding="utf-8", errors="replace")
        # Ignore fenced code blocks: example links are not navigation.
        text = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
        for match in LINK_RE.finditer(text):
            target = match.group(1).strip("<>")
            if target.startswith(SKIP_PREFIXES):
                continue
            file_part = urllib.parse.unquote(target.split("#", 1)[0])
            if not file_part:
                continue
            checked += 1
            resolved = (path.parent / file_part).resolve()
            # GitHub wiki style: [Home](Home) resolves to Home.md.
            wiki_resolved = (path.parent / f"{file_part}.md").resolve()
            generated_wiki_page = (
                path.parent.name == "wiki"
                and path.parent.parent.name == "docs"
                and file_part in GENERATED_WIKI_PAGES
            )
            if (
                not resolved.exists()
                and not wiki_resolved.exists()
                and not generated_wiki_page
            ):
                problems.append(
                    f"{path.relative_to(root)}: broken link {target!r}"
                )

    print(f"Checked {checked} internal links in {len(files)} Markdown files.")
    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        return 1
    print("No broken internal documentation links.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
