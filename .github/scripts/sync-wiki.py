#!/usr/bin/env python3
"""Validate docs/wiki and mirror it into a checkout of the GitHub wiki.

The wiki tab is a separate git repository (<owner>/<repo>.wiki.git).
docs/wiki in this repository is the single source of truth; the wiki
workflow clones the wiki repository, runs this script against the
clone and pushes when something changed. Manual edits in the wiki web
editor are overwritten by the next sync.

The Changelog wiki page is generated from CHANGELOG.md so the release
history in the wiki can never drift from the repository. Tracker
references are stripped from the generated page.

Usage:
  sync-wiki.py --check                 validate only, write nothing
  sync-wiki.py --target <wiki-clone>   validate, then mirror into clone
"""

import argparse
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WIKI_SOURCE = ROOT / "docs" / "wiki"
CHANGELOG = ROOT / "CHANGELOG.md"
GENERATED_PAGES = {"Changelog.md"}
REQUIRED_PAGES = {"Home.md", "_Sidebar.md", "_Footer.md"}
FORBIDDEN = [
    (re.compile(r"hauknetz"), "old production domain, use nodcord.uplytech.de"),
    (re.compile(r"MIT licensed|MIT License"), "licence is BSD 3-Clause, not MIT"),
    (re.compile(r"\(#\d+\)"), "tracker reference in wiki text"),
]
EMOJI = re.compile(
    "[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]"
)
WIKI_LINK = re.compile(r"\]\(([A-Za-z0-9][A-Za-z0-9\-]*)\)")


def build_pages() -> dict[str, str]:
    pages: dict[str, str] = {}
    for path in sorted(WIKI_SOURCE.glob("*.md")):
        pages[path.name] = path.read_text(encoding="utf-8")
    pages["Changelog.md"] = build_changelog_page()
    return pages


def build_changelog_page() -> str:
    text = CHANGELOG.read_text(encoding="utf-8")
    # Drop the repository-only intro links and tracker references; the
    # wiki page links back to the canonical files instead.
    text = re.sub(r"\s*\(#\d+(?:,\s*#\d+)*\)", "", text)
    text = re.sub(r",\s*#\d+", "", text)
    header = (
        "# Changelog\n\n"
        "Generated automatically from `CHANGELOG.md` in the repository; "
        "do not edit this page by hand. Published releases are also "
        "announced in [Discussions](https://github.com/VectoDE/NodCord/discussions) "
        "and listed under [Releases](https://github.com/VectoDE/NodCord/releases).\n\n"
    )
    body = re.sub(r"^# Changelog\s*", "", text, count=1)
    return header + body.lstrip()


def validate(pages: dict[str, str]) -> list[str]:
    problems: list[str] = []
    for required in sorted(REQUIRED_PAGES):
        if required not in pages:
            problems.append(f"missing required wiki page: {required}")
    known = {name[:-3] for name in pages}
    for name, text in sorted(pages.items()):
        if name in GENERATED_PAGES:
            continue
        for pattern, reason in FORBIDDEN:
            if pattern.search(text):
                problems.append(f"{name}: {reason}")
        if EMOJI.search(text):
            problems.append(f"{name}: emoji in wiki text")
        for target in WIKI_LINK.findall(text):
            if target not in known:
                problems.append(f"{name}: wiki link to missing page {target}")
    sidebar = pages.get("_Sidebar.md", "")
    for name in sorted(pages):
        if name.startswith("_"):
            continue
        if f"]({name[:-3]})" not in sidebar:
            problems.append(f"_Sidebar.md does not link {name}")
    return problems


def mirror(pages: dict[str, str], target: Path) -> list[str]:
    changed: list[str] = []
    for existing in sorted(target.glob("*.md")):
        if existing.name not in pages:
            existing.unlink()
            changed.append(f"deleted {existing.name}")
    for name, text in sorted(pages.items()):
        destination = target / name
        if not destination.exists() or destination.read_text(encoding="utf-8") != text:
            destination.write_text(text, encoding="utf-8")
            changed.append(f"wrote {name}")
    return changed


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="validate only")
    parser.add_argument("--target", type=Path, help="wiki clone to mirror into")
    args = parser.parse_args()

    if not WIKI_SOURCE.is_dir():
        print(f"wiki source not found: {WIKI_SOURCE}", file=sys.stderr)
        return 1
    pages = build_pages()
    problems = validate(pages)
    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        return 1
    print(f"wiki validation ok: {len(pages)} pages "
          f"({len(pages) - len(GENERATED_PAGES)} from docs/wiki, "
          f"{len(GENERATED_PAGES)} generated)")
    if args.check:
        return 0
    if args.target is None:
        print("either --check or --target is required", file=sys.stderr)
        return 2
    if not (args.target / ".git").exists():
        print(f"target is not a git clone: {args.target}", file=sys.stderr)
        return 1
    changed = mirror(pages, args.target)
    if changed:
        for line in changed:
            print(line)
    else:
        print("wiki already up to date, nothing to publish")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
