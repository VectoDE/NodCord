#!/usr/bin/env python3
"""Fail on decorative emojis in the repository tree, comments and messages.

Rule (owner directive): few emojis, real graphics and icons instead of
decorative emojis, and no emojis in code comments, reviews or commit
messages. The only remaining emojis are functional Discord symbols where
the emoji is the interface mechanism itself (poll, giveaway, suggestion
and game vote reactions, the counting confirmation reaction and the
Connect Four board), plus the user-facing catalog texts that name those
reactions. That allowlist is per file and per character below; comment
lines are never allowlisted, in any file.

Modes:
    python3 .github/scripts/check-emoji-guard.py
        Scan every tracked text file (the default, also wired as
        ``npm run check:emoji`` and mirrored by the Jest guard test, so
        it runs in CI).
    python3 .github/scripts/check-emoji-guard.py --range BASE..HEAD
        Check commit messages and added comment lines in a git range.
    python3 .github/scripts/check-emoji-guard.py --message-file commit.txt
        Check a single commit-message file.

Vendor and generated paths are third-party content and are excluded.
Box-drawing and block characters used for trees and bars, and plain
typographic arrows, are not emojis and are not flagged.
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
    "\u2300-\u23FF"          # misc technical symbols with emoji forms
    "\u2600-\u27BF"          # misc symbols and dingbats
    "\u2B00-\u2BFF"          # stars, arrows used as decoration
    "\u203C\u2049\u3030\u303D"  # double exclamation, question, wavy dash
    "\u200D"                  # zero-width joiner (invisible emoji glue)
    "\u20E3"                  # combining enclosing keycap
    "\uFE0F"                  # variation selector-16 (emoji presentation)
    "]"
)
COMMENT_RE = re.compile(r"^\s*(//|/\*|\*|#|<!--|--)")
EXCLUDED_PREFIXES = ("public/assets/vendor/", "dist/", "node_modules/")
TEXT_SUFFIXES = {
    ".ts", ".js", ".mjs", ".cjs", ".json", ".md", ".yml", ".yaml", ".py",
    ".sh", ".sql", ".prisma", ".ejs", ".html", ".css", ".txt", ".svg",
    ".xml", ".toml", ".ini", ".cfg",
}

# Functional Discord symbols, per file and per character. Anything else,
# anywhere else, is decorative and fails. Comment lines never qualify.
_KEYCAP = {"\uFE0F", "\u20E3"}
_ALLOWLIST: dict[str, set[str]] = {
    # Poll option reactions (keycap digits).
    "src/bot/commands/Community/poll.community.ts": set(_KEYCAP),
    # Giveaway entry reaction.
    "src/bot/commands/Community/giveaway.community.ts": {"\U0001F389"},
    # Suggestion vote reactions.
    "src/bot/commands/Community/suggest.community.ts": {
        "\U0001F44D", "\U0001F44E",
    },
    # Meme-war vote reactions (keycap digits).
    "src/bot/commands/Game/memeWar.game.ts": set(_KEYCAP),
    # Would-you-rather vote reactions and the labels naming them.
    "src/bot/commands/Game/wouldyourather.game.ts": {
        "\U0001F170", "\U0001F171", "\uFE0F",
    },
    # Counting confirmation reaction.
    "src/bot/events/messageCreate.event.ts": {"\u2705"},
    # Connect Four board symbols and column keycaps.
    "src/bot/services/guildFeatures.service.ts": {
        "\U0001F534", "\U0001F7E1", "\u26AA",
    } | _KEYCAP,
    # Catalog texts naming the vote reactions and board symbols above.
    "src/i18n/catalogs/en.ts": {
        "\U0001F44D", "\U0001F44E", "\U0001F534", "\U0001F7E1",
    } | _KEYCAP,
    "src/i18n/catalogs/de.ts": {
        "\U0001F44D", "\U0001F44E", "\U0001F534", "\U0001F7E1",
    } | _KEYCAP,
}


def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], text=True)


def check_text(label: str, text: str, problems: list[str]) -> None:
    for line_number, line in enumerate(text.splitlines(), start=1):
        found = EMOJI_RE.findall(line)
        if found:
            problems.append(
                f"{label}:{line_number}: emoji {''.join(found)!r} "
                f"in {line.strip()!r}"
            )


def check_tree(problems: list[str]) -> int:
    """Scan every tracked text file; return how many files were scanned."""
    scanned = 0
    for relative in git("ls-files").splitlines():
        if relative.startswith(EXCLUDED_PREFIXES):
            continue
        path = Path(relative)
        if path.suffix not in TEXT_SUFFIXES and not path.name.startswith("."):
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        scanned += 1
        allowed = _ALLOWLIST.get(relative, set())
        for line_number, line in enumerate(text.splitlines(), start=1):
            found = EMOJI_RE.findall(line)
            if not found:
                continue
            if COMMENT_RE.match(line):
                problems.append(
                    f"{relative}:{line_number}: emoji in comment "
                    f"{line.strip()!r}; comments never carry emojis"
                )
                continue
            unexpected = [char for char in found if char not in allowed]
            if unexpected:
                problems.append(
                    f"{relative}:{line_number}: decorative emoji "
                    f"{''.join(unexpected)!r} in {line.strip()!r}; use a "
                    "real graphic or icon, or document a functional "
                    "Discord symbol in the allowlist"
                )
    return scanned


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
        help="check a single commit-message file instead of the tree",
    )
    args = parser.parse_args()

    problems: list[str] = []
    scanned = 0
    if args.message_file:
        check_text(
            str(args.message_file),
            args.message_file.read_text(encoding="utf-8"),
            problems,
        )
    if args.range:
        check_range(args.range, problems)
    if not args.message_file and not args.range:
        scanned = check_tree(problems)

    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        print(
            "Few emojis, real graphics instead, and no emojis in comments "
            "or commit messages. Use plain English text or a real "
            "icon/graphic.",
            file=sys.stderr,
        )
        return 1
    if scanned:
        print(
            f"Emoji guard clean: {scanned} tracked text files scanned, "
            "only allowlisted functional Discord symbols remain, and no "
            "comment carries an emoji."
        )
    else:
        print("Emoji guard clean: no emojis in checked comments or commit messages.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
