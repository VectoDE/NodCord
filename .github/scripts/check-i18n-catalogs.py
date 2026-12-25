#!/usr/bin/env python3
"""Check that every i18n catalog carries exactly the English keys.

English (`en.ts`) is the fallback catalog and defines the key set. Every
other catalog in the same directory must provide the same keys, with the
same `{placeholder}` names per key and no empty values, so a missing or
drifted translation fails CI instead of silently falling back at runtime.

Usage:
    python3 .github/scripts/check-i18n-catalogs.py [--catalog-dir src/i18n/catalogs]

Exit code 0 means all catalogs are complete and consistent.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

# 'group.key': 'value' or "value" (value may continue on the next line;
# double quotes are used when the text itself contains an apostrophe)
ENTRY_RE = re.compile(
    r"'(?P<key>[a-zA-Z0-9_.-]+)'\s*:\s*"
    r"(?:'(?P<single>(?:[^'\\]|\\.)*)'|\"(?P<double>(?:[^\"\\]|\\.)*)\")",
    re.DOTALL,
)
PLACEHOLDER_RE = re.compile(r"\{([a-zA-Z0-9_]+)\}")


def parse_catalog(path: Path) -> dict[str, str]:
    text = path.read_text(encoding="utf-8")
    entries: dict[str, str] = {}
    for match in ENTRY_RE.finditer(text):
        key = match.group("key")
        if key in entries:
            raise ValueError(f"{path.name}: duplicate key {key!r}")
        entries[key] = match.group("single") or match.group("double") or ""
    if not entries:
        raise ValueError(f"{path.name}: no catalog entries found")
    return entries


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--catalog-dir",
        type=Path,
        default=Path("src/i18n/catalogs"),
        help="directory holding <locale>.ts catalogs (default: src/i18n/catalogs)",
    )
    args = parser.parse_args()

    catalog_dir: Path = args.catalog_dir
    english_path = catalog_dir / "en.ts"
    if not english_path.is_file():
        print(f"ERROR: English catalog not found: {english_path}", file=sys.stderr)
        return 1

    problems: list[str] = []
    try:
        english = parse_catalog(english_path)
    except ValueError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    catalog_files = sorted(catalog_dir.glob("*.ts"))
    locales = [path.stem for path in catalog_files]
    if "de" not in locales:
        problems.append("German catalog de.ts is missing (EN/DE is the standard)")

    for path in catalog_files:
        try:
            catalog = parse_catalog(path)
        except ValueError as exc:
            problems.append(str(exc))
            continue
        missing = sorted(set(english) - set(catalog))
        extra = sorted(set(catalog) - set(english))
        for key in missing:
            problems.append(f"{path.name}: missing key {key!r}")
        for key in extra:
            problems.append(f"{path.name}: key {key!r} is not in en.ts")
        for key, value in catalog.items():
            if not value.strip():
                problems.append(f"{path.name}: empty value for {key!r}")
            if key in english:
                expected = set(PLACEHOLDER_RE.findall(english[key]))
                actual = set(PLACEHOLDER_RE.findall(value))
                if expected != actual:
                    problems.append(
                        f"{path.name}: placeholders for {key!r} are "
                        f"{sorted(actual)}, expected {sorted(expected)}"
                    )
        print(f"{path.name}: {len(catalog)} keys")

    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        return 1
    print(
        f"All {len(catalog_files)} catalogs ({', '.join(locales)}) carry "
        f"the same {len(english)} keys with matching placeholders."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
