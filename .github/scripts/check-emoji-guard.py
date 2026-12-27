#!/usr/bin/env python3
"""Fail on new decorative emojis in comments and commit messages.

Rule (owner directive): no emojis in comments, reviews or
commit messages; real graphics and icons instead of decorative emojis.
Functional Discord symbols (poll/giveaway reactions, game boards) live in
user-facing strings, not in comments, so this guard only inspects:

- commit messages in a git range (`--range BASE..HEAD`), and
- added comment lines in that range's diff (`//`, `/*`, `*`, `#`, `<!--`),
  excluding vendor and generated paths.

Existing emojis elsewhere in the tree are tracked as follow-up work; this guard is a
ratchet that stops new ones from landing while that cleanup runs.

Usage:
    python3 .github/scripts/check-emoji-guard.py --range origin/main..HEAD
    python3 .github/scripts/check-emoji-guard.py --message-file commit.txt
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

EMOJI_RE = re.compile(
    "["
    "\U0001F000-\U0001FAFF"  # pictographs, emoticons, transport, symbols
    "\u2600-\u27BF"          # misc symbols and dingbats
    "\uFE0F"                 # variation selector-16 (emoji presentation)
    "\u2B00-\u2BFF"          # stars, arrows used as decoration
    "]"
)
COMMENT_RE = re.compile(r"^\s*(//|/\*|\*|#|<!--)")
EXCLUDED_PREFIXES = ("public/assets/vendor/", "dist/", "node_modules/")


def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], text=True)


def check_text(label: str, text: str, problems: list[str]) -> None:
    for line_number, line in enumerate(text.splitlines(), start=1):
        found = EMOJI_RE.findall(line)
        if found:
            problems.append(
                f"{label}:{line_number}: emoji {''.join(found)!r} in {line.strip()!r}"
            )


def check_range(rev_range: str, problems: list[str]) -> None:
    messages = git("log", "--format=%H%n%B%x1e", rev_range)
    for record in messages.split("\x1e"):
        record = record.strip("\n")
        if not record.strip():
            continue
        sha, _, body = record.partition("\n")
        check_text(f"commit {sha[:9]} message", body, problems)

    diff = git("diff", "--unified=0", "--no-color", rev_range)
    current_file = ""
    for line in diff.splitlines():
        if line.startswith("+++ b/"):
            current_file = line[len("+++ b/"):]
            continue
        if not line.startswith("+") or line.startswith("+++"):
            continue
        if current_file.startswith(EXCLUDED_PREFIXES):
            continue
        added = line[1:]
        if COMMENT_RE.match(added):
            check_text(f"{current_file} added comment", added, problems)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--range", help="git range to inspect, e.g. origin/main..HEAD")
    parser.add_argument(
        "--message-file",
        type=Path,
        help="check a single commit-message file instead of a range",
    )
    args = parser.parse_args()
    if not args.range and not args.message_file:
        parser.error("pass --range or --message-file")

    problems: list[str] = []
    if args.message_file:
        check_text(
            str(args.message_file),
            args.message_file.read_text(encoding="utf-8"),
            problems,
        )
    if args.range:
        check_range(args.range, problems)

    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        print(
            "No emojis in comments or commit messages. "
            "Use plain English text or a real icon/graphic.",
            file=sys.stderr,
        )
        return 1
    print("Emoji guard clean: no emojis in checked comments or commit messages.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
