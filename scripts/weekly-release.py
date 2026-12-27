#!/usr/bin/env python3
"""Weekly automatic release planning for NodCord (#225).

Owner rule (2026-12-25): a workflow checks weekly whether main has new
changes since the last release. If yes, it creates a new release with
correct semantic versioning, tag, English release notes from the real
changes and a banner with version and title. If nothing new is there,
no release is created. Nothing is invented: notes list the real commit
titles in the range.

This script is the testable core; .github/workflows/weekly-release.yml
is the thin scheduled wrapper. Modes:

  plan     Print a JSON plan: release or no-release, with the reason,
           base tag, next version, bump kind, title and commit list.
  notes    Write English release notes for the planned version.
  prepare  Bump package.json/package-lock.json, move the CHANGELOG
           [Unreleased] section to the new version and write the notes
           file under docs/releases/notes/. The workflow generates the
           banner PNG and commits/tags/publishes.

Guards (no release, exit 0, reason in the plan):
- The prepared chain in docs/releases/manifest.json is incomplete
  (a stable manifest version has no tag yet): the chain comes first.
- package.json declares a pre-release whose tag does not exist yet
  (beta gate pending) or a pre-release line is active.
- No commits since the latest stable tag, or only docs/ci/chore/test/
  style commits (no product change worth a release).

Version bump from conventional commit subjects in the range:
breaking change -> major (minor while major is 0), feat -> minor,
everything else release-worthy -> patch.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

SEMVER_RE = re.compile(r"^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$")
CONVENTIONAL_RE = re.compile(
    r"^([a-z]+)(?:\([^)]*\))?(!)?:\s*(.+)$"
)
RELEASE_TYPES = {"feat", "fix", "perf", "refactor", "security", "revert"}
SKIP_TYPES = {"docs", "ci", "chore", "test", "style", "build"}


def git(*args: str, root: Path) -> str:
    return subprocess.check_output(
        ["git", *args], cwd=root, text=True
    ).strip()


def parse(version: str) -> tuple[int, int, int, str] | None:
    match = SEMVER_RE.match(version.strip())
    if not match:
        return None
    return (
        int(match.group(1)),
        int(match.group(2)),
        int(match.group(3)),
        match.group(4) or "",
    )


def tags(root: Path) -> list[str]:
    out = git("tag", "--list", "v*", root=root)
    return [line for line in out.splitlines() if parse(line)]


def stable_tags(root: Path) -> list[str]:
    return [t for t in tags(root) if not parse(t)[3]]


def bump(version: str, kind: str) -> str:
    major, minor, patch, _ = parse(version)
    if kind == "major":
        return f"{major + 1}.0.0" if major else f"0.{minor + 1}.0"
    if kind == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def classify(subjects: list[str]) -> tuple[str, list[str]]:
    """Return (bump kind or 'none', release-worthy subjects)."""
    worthy: list[str] = []
    kind = "patch"
    for subject in subjects:
        match = CONVENTIONAL_RE.match(subject)
        if not match:
            # Unconventional subjects are real changes; count them as
            # patch-worthy instead of silently dropping them.
            worthy.append(subject)
            continue
        ctype, breaking, _ = match.groups()
        if breaking or "BREAKING CHANGE" in subject:
            kind = "major"
            worthy.append(subject)
        elif ctype == "feat":
            if kind == "patch":
                kind = "minor"
            worthy.append(subject)
        elif ctype in RELEASE_TYPES:
            worthy.append(subject)
        elif ctype in SKIP_TYPES:
            continue
        else:
            worthy.append(subject)
    if not worthy:
        return "none", []
    return kind, worthy


def plan(root: Path) -> dict:
    package = json.loads((root / "package.json").read_text(encoding="utf-8"))
    package_version = package["version"]
    all_tags = tags(root)
    stable = stable_tags(root)
    result: dict = {
        "release": False,
        "reason": "",
        "package_version": package_version,
        "latest_stable_tag": None,
        "next_version": None,
        "bump": None,
        "title": None,
        "commits": [],
    }
    # Guard: prepared chain first.
    manifest_path = root / "docs/releases/manifest.json"
    if manifest_path.exists():
        rows = json.loads(manifest_path.read_text(encoding="utf-8"))
        rows = rows["releases"] if isinstance(rows, dict) else rows
        missing = [
            row["tag"]
            for row in rows
            if not row.get("prerelease") and row["tag"] not in all_tags
        ]
        if missing:
            result["reason"] = (
                f"release chain incomplete: {len(missing)} stable "
                f"manifest versions have no tag yet (first: {missing[0]}); "
                "weekly releases start after the chain"
            )
            return result
    # Guard: pre-release line pending or active.
    parsed_package = parse(package_version)
    if parsed_package and parsed_package[3]:
        result["reason"] = (
            f"package.json declares pre-release {package_version}; "
            "weekly stable releases wait for the pre-release gate"
        )
        return result
    if not stable:
        result["reason"] = "no stable release tag exists yet"
        return result
    base = max(stable, key=lambda t: parse(t))
    result["latest_stable_tag"] = base
    # A version bump already merged (package ahead of the latest tag)
    # is published as-is; this closes the bump-PR auto-merge loop.
    if parse(package_version) > parse(base):
        subjects = git(
            "log", "--no-merges", "--format=%s", f"{base}..HEAD", root=root
        ).splitlines()
        subjects = [s for s in subjects if s.strip()]
        kind, worthy = classify(subjects)
        result.update(
            release=True,
            reason="package.json version is ahead of the latest tag",
            next_version=package_version,
            bump=kind if kind != "none" else "patch",
            commits=subjects,
        )
        result["title"] = make_title(worthy or subjects, package_version)
        return result
    log = git(
        "log", "--no-merges", "--format=%H%x09%s", f"{base}..HEAD", root=root
    )
    entries = []
    for line in log.splitlines():
        if "\t" in line:
            sha, subject = line.split("\t", 1)
            entries.append({"sha": sha, "subject": subject})
    subjects = [entry["subject"] for entry in entries]
    # The version-bump commit of a previous weekly run is not a change.
    subjects = [
        s for s in subjects if not s.startswith("chore(release): v")
    ]
    if not subjects:
        result["reason"] = f"no new commits on main since {base}"
        return result
    kind, worthy = classify(subjects)
    if kind == "none":
        result["reason"] = (
            f"{len(subjects)} commit(s) since {base}, but only "
            "docs/ci/chore/test/style changes; no release"
        )
        result["commits"] = subjects
        return result
    next_version = bump(base, kind)
    if f"v{next_version}" in all_tags:
        result["reason"] = f"tag v{next_version} already exists"
        return result
    result.update(
        release=True,
        reason=f"{len(worthy)} release-worthy change(s) since {base}",
        next_version=next_version,
        bump=kind,
        commits=subjects,
        title=make_title(worthy, next_version),
    )
    return result


def make_title(worthy: list[str], version: str) -> str:
    """Banner/release title from the first feat, else first change."""
    chosen = None
    for subject in worthy:
        match = CONVENTIONAL_RE.match(subject)
        if match and match.group(1) == "feat":
            chosen = match.group(3)
            break
    if chosen is None and worthy:
        match = CONVENTIONAL_RE.match(worthy[0])
        chosen = match.group(3) if match else worthy[0]
    if not chosen:
        return f"Weekly release v{version}"
    title = chosen.strip().rstrip(".")
    title = title[:1].upper() + title[1:]
    return title[:80]


def notes_text(root: Path, planned: dict) -> str:
    version = planned["next_version"]
    title = planned["title"]
    base = planned["latest_stable_tag"]
    lines = [
        f"# NodCord v{version}",
        "",
        f"![NodCord v{version} - {title}]"
        f"(https://raw.githubusercontent.com/VectoDE/NodCord/main"
        f"/docs/releases/banners/v{version}.png)",
        "",
        f"## {title}",
        "",
        "Weekly automated release: new changes landed on `main` since "
        f"`{base}`, so this version was created automatically with "
        "correct semantic versioning. The notes below list the real "
        "commit titles in that range; nothing was added or invented.",
        "",
        f"## Changes since {base}",
        "",
    ]
    lines.extend(f"- {subject}" for subject in planned["commits"])
    lines.extend(
        [
            "",
            "## Artifact",
            "",
            "npm tarball with SHA256 checksum, the banner PNG and the "
            "automatic source archive are attached as release assets.",
            "",
        ]
    )
    return "\n".join(lines)


def prepare(root: Path, planned: dict) -> None:
    version = planned["next_version"]
    # package.json + package-lock.json version fields.
    for name in ("package.json", "package-lock.json"):
        path = root / name
        if not path.exists():
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        data["version"] = version
        packages = data.get("packages")
        if isinstance(packages, dict) and "" in packages:
            packages[""]["version"] = version
        path.write_text(
            json.dumps(data, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
    # CHANGELOG: [Unreleased] becomes [version] - date, fresh section.
    changelog = root / "CHANGELOG.md"
    if changelog.exists():
        text = changelog.read_text(encoding="utf-8")
        today = date.today().isoformat()
        text = text.replace(
            "## [Unreleased]",
            f"## [Unreleased]\n\n## [{version}] - {today}",
            1,
        )
        changelog.write_text(text, encoding="utf-8")
    notes_path = root / f"docs/releases/notes/v{version}.md"
    notes_path.parent.mkdir(parents=True, exist_ok=True)
    notes_path.write_text(notes_text(root, planned), encoding="utf-8")
    print(f"Prepared v{version}: package, changelog, {notes_path}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("mode", choices=["plan", "notes", "prepare"])
    parser.add_argument("--root", type=Path, default=Path("."))
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    planned = plan(args.root)
    if args.mode == "plan":
        print(json.dumps(planned, indent=2))
        return 0
    if not planned["release"]:
        print(f"No release: {planned['reason']}")
        return 0
    if args.mode == "notes":
        text = notes_text(args.root, planned)
        if args.out:
            args.out.write_text(text, encoding="utf-8")
        else:
            print(text)
        return 0
    prepare(args.root, planned)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
