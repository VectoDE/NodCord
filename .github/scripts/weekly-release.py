#!/usr/bin/env python3
"""Automatic weekly release planning and preparation for NodCord.

Rule: a scheduled workflow checks once a week whether ``main`` has new
release-worthy changes since the last release tag. If yes, it creates the
next release automatically: semantic version derived from the real
commits, tag, English release notes from the real commit titles and a
banner with version and title. If nothing release-worthy landed, no
release is created. Nothing is invented.

Modes:
  plan     Print a JSON plan (release or no-release, with the reason,
           base tag, next version, bump kind, title, commit list).
  notes    Write the English release notes for the planned version.
  prepare  Bump package.json/package-lock.json, move the CHANGELOG
           [Unreleased] section to the new version and write the notes
           file under docs/releases/notes/. The workflow then generates
           the banner PNG, commits, tags and publishes.

Version derivation from Conventional Commits in the range since the
base tag (merge commits excluded):
  - breaking change (``type!:`` / ``type(scope)!:`` subject or a
    ``BREAKING CHANGE:`` / ``BREAKING-CHANGE:`` footer) -> major,
    or minor while the current major version is 0.
  - ``feat`` -> minor.
  - ``fix``, ``perf``, ``refactor``, ``security``, ``revert`` and
    unconventional subjects -> patch.
  - ``chore(deps)`` / ``chore(deps-dev)`` with a major version jump
    -> patch (a dependency major can change behaviour, so it ships).
  - only ``docs``/``ci``/``chore``/``test``/``style``/``build``
    commits -> no release.

Pre-release line: while package.json declares a pre-release whose tag
exists (for example 1.0.0-beta.1), new release-worthy commits produce
the next pre-release of the same line (1.0.0-beta.2) and are published
as a GitHub pre-release, never as latest. Graduating to the stable
version is a deliberate product decision: set package.json to the
stable version and the next weekly run publishes it as-is (the
package-ahead path below). The automation never graduates on its own.

Guards (no release, exit 0, reason in the plan):
  - the prepared release chain in docs/releases/manifest.json is
    incomplete (a manifest version has no tag yet): chain first.
  - no commits since the base tag, or no release-worthy commit.
  - the computed next tag already exists.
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
CONVENTIONAL_RE = re.compile(r"^([a-z]+)(?:\(([^)]*)\))?(!)?:\s*(.+)$")
BREAKING_FOOTER_RE = re.compile(r"^BREAKING[ -]CHANGE:", re.MULTILINE)
ISSUE_SUFFIX_RE = re.compile(r"(?:\s*\(#\d+(?:,\s*#\d+)*\))+\s*$")
DEPS_MAJOR_RE = re.compile(
    r"^chore\(deps(?:-dev)?\): bump .+ from (\d+)\.\d+\.\d+ to (\d+)\.\d+\.\d+"
)
RELEASE_TYPES = {"feat", "fix", "perf", "refactor", "security", "revert"}
SKIP_TYPES = {"docs", "ci", "chore", "test", "style", "build"}
BUMP_RANK = {"patch": 1, "minor": 2, "major": 3}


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


def semver_key(version: str) -> tuple:
    """Sort key with correct SemVer pre-release ordering.

    1.0.0-beta.1 < 1.0.0-beta.2 < 1.0.0; numeric pre-release
    identifiers compare numerically and rank below alphanumeric ones.
    """
    major, minor, patch, pre = parse(version)
    if not pre:
        return (major, minor, patch, 1, ())
    identifiers = tuple(
        (0, int(part), "") if part.isdigit() else (1, 0, part)
        for part in pre.split(".")
    )
    return (major, minor, patch, 0, identifiers)


def tags(root: Path) -> list[str]:
    out = git("tag", "--list", "v*", root=root)
    return [line for line in out.splitlines() if parse(line)]


def bump(version: str, kind: str) -> str:
    major, minor, patch, _ = parse(version)
    if kind == "major":
        return f"{major + 1}.0.0" if major else f"0.{minor + 1}.0"
    if kind == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def next_prerelease(version: str) -> str:
    """1.0.0-beta.1 -> 1.0.0-beta.2; 1.0.0-beta -> 1.0.0-beta.1."""
    major, minor, patch, pre = parse(version)
    parts = pre.split(".")
    if parts and parts[-1].isdigit():
        parts[-1] = str(int(parts[-1]) + 1)
    else:
        parts.append("1")
    return f"{major}.{minor}.{patch}-{'.'.join(parts)}"


def clean_subject(subject: str) -> str:
    """Commit subject without trailing pull-request references."""
    return ISSUE_SUFFIX_RE.sub("", subject).strip()


def classify(entries: list[dict]) -> tuple[str, list[dict], list[dict]]:
    """Return (bump kind or 'none', release-worthy entries, breaking)."""
    worthy: list[dict] = []
    breaking: list[dict] = []
    kind = "patch"
    for entry in entries:
        subject = entry["subject"]
        if subject.startswith("chore(release): v"):
            continue
        match = CONVENTIONAL_RE.match(subject)
        is_breaking = bool(
            (match and match.group(3))
            or BREAKING_FOOTER_RE.search(entry.get("body", ""))
        )
        if is_breaking:
            kind = "major"
            worthy.append(entry)
            breaking.append(entry)
            continue
        if not match:
            # Unconventional subjects are real changes; count them as
            # patch-worthy instead of silently dropping them.
            worthy.append(entry)
            continue
        ctype = match.group(1)
        if ctype == "feat":
            if BUMP_RANK[kind] < BUMP_RANK["minor"]:
                kind = "minor"
            worthy.append(entry)
        elif ctype in RELEASE_TYPES:
            worthy.append(entry)
        elif ctype in SKIP_TYPES:
            deps = DEPS_MAJOR_RE.match(subject)
            if deps and int(deps.group(2)) > int(deps.group(1)):
                worthy.append(entry)
            continue
        else:
            worthy.append(entry)
    if not worthy:
        return "none", [], []
    return kind, worthy, breaking


def commits_since(root: Path, base: str) -> list[dict]:
    log = git(
        "log",
        "--no-merges",
        "--format=%H%x09%s%x09%b%x1e",
        f"{base}..HEAD",
        root=root,
    )
    entries = []
    for record in log.split("\x1e"):
        record = record.strip("\n")
        if not record.strip():
            continue
        parts = record.split("\t", 2)
        if len(parts) < 2:
            continue
        entries.append(
            {
                "sha": parts[0].strip(),
                "subject": parts[1].strip(),
                "body": parts[2] if len(parts) > 2 else "",
            }
        )
    return entries


def make_title(worthy: list[dict], version: str) -> str:
    """Banner/release title from the first feat, else first change."""
    chosen = None
    for entry in worthy:
        match = CONVENTIONAL_RE.match(entry["subject"])
        if match and match.group(1) == "feat":
            chosen = match.group(4)
            break
    if chosen is None and worthy:
        match = CONVENTIONAL_RE.match(worthy[0]["subject"])
        chosen = match.group(4) if match else worthy[0]["subject"]
    if not chosen:
        return f"Weekly release v{version}"
    title = clean_subject(chosen).rstrip(".")
    title = title[:1].upper() + title[1:]
    return title[:80]


def plan(root: Path) -> dict:
    package = json.loads((root / "package.json").read_text(encoding="utf-8"))
    package_version = package["version"]
    if not parse(package_version):
        raise ValueError(f"package.json version is not SemVer: {package_version}")
    all_tags = tags(root)
    stable = [t for t in all_tags if not parse(t)[3]]
    result: dict = {
        "release": False,
        "reason": "",
        "package_version": package_version,
        "latest_stable_tag": max(stable, key=semver_key) if stable else None,
        "base_tag": None,
        "next_version": None,
        "bump": None,
        "prerelease": False,
        "title": None,
        "commits": [],
        "worthy_commits": [],
        "breaking_commits": [],
        "notes_path": None,
        "banner_path": None,
    }
    # Guard: the prepared release chain comes first.
    manifest_path = root / "docs/releases/manifest.json"
    if manifest_path.exists():
        rows = json.loads(manifest_path.read_text(encoding="utf-8"))
        rows = rows["releases"] if isinstance(rows, dict) else rows
        missing = [row["tag"] for row in rows if row["tag"] not in all_tags]
        if missing:
            result["reason"] = (
                f"release chain incomplete: {len(missing)} manifest "
                f"versions have no tag yet (first: {missing[0]}); "
                "weekly releases start after the chain"
            )
            return result
    if not all_tags:
        result["reason"] = "no release tag exists yet"
        return result

    package_tag = f"v{package_version}"
    # A version already declared in package.json but not tagged yet is
    # published as-is. This is also how a pre-release line graduates:
    # set package.json to the stable version deliberately.
    if package_tag not in all_tags and semver_key(package_version) > semver_key(
        max(all_tags, key=semver_key)
    ):
        base = max(all_tags, key=semver_key)
        entries = commits_since(root, base)
        kind, worthy, breaking = classify(entries)
        result.update(
            release=True,
            reason="package.json version is ahead of the latest tag",
            base_tag=base,
            next_version=package_version,
            bump=kind if kind != "none" else "patch",
            prerelease=bool(parse(package_version)[3]),
            commits=[e["subject"] for e in entries],
            worthy_commits=[e["subject"] for e in worthy],
            breaking_commits=[e["subject"] for e in breaking],
        )
        result["title"] = make_title(worthy or entries, package_version)
        return finish(result)

    # Base is the newest tag overall, so a pre-release line continues
    # from its own tag instead of re-releasing stable-range commits.
    base = max(all_tags, key=semver_key)
    result["base_tag"] = base
    entries = commits_since(root, base)
    subjects = [e["subject"] for e in entries]
    if not subjects:
        result["reason"] = f"no new commits on main since {base}"
        return result
    kind, worthy, breaking = classify(entries)
    if kind == "none":
        result["reason"] = (
            f"{len(subjects)} commit(s) since {base}, but only "
            "docs/ci/chore/test/style/build changes; no release"
        )
        result["commits"] = subjects
        return result

    if parse(base)[3]:
        # Active pre-release line: next pre-release of the same line.
        next_version = next_prerelease(base)
        prerelease = True
    else:
        next_version = bump(base, kind)
        prerelease = False
    if f"v{next_version}" in all_tags:
        result["reason"] = f"tag v{next_version} already exists"
        return result
    result.update(
        release=True,
        reason=f"{len(worthy)} release-worthy change(s) since {base}",
        next_version=next_version,
        bump=kind,
        prerelease=prerelease,
        commits=subjects,
        worthy_commits=[e["subject"] for e in worthy],
        breaking_commits=[e["subject"] for e in breaking],
        title=make_title(worthy, next_version),
    )
    return finish(result)


def finish(result: dict) -> dict:
    version = result["next_version"]
    result["notes_path"] = f"docs/releases/notes/v{version}.md"
    result["banner_path"] = f"docs/releases/banners/v{version}.png"
    return result


def notes_text(planned: dict) -> str:
    version = planned["next_version"]
    title = planned["title"]
    base = planned["base_tag"]
    groups: dict[str, list[str]] = {
        "Breaking changes": [],
        "Features": [],
        "Fixes and improvements": [],
        "Other changes": [],
    }
    breaking = set(planned["breaking_commits"])
    for subject in planned["commits"]:
        if subject.startswith("chore(release): v"):
            continue
        line = f"- {clean_subject(subject)}"
        match = CONVENTIONAL_RE.match(subject)
        if subject in breaking:
            groups["Breaking changes"].append(line)
        elif match and match.group(1) == "feat":
            groups["Features"].append(line)
        elif match and match.group(1) in RELEASE_TYPES:
            groups["Fixes and improvements"].append(line)
        elif match and match.group(1) in SKIP_TYPES and not DEPS_MAJOR_RE.match(
            subject
        ):
            groups["Other changes"].append(line)
        else:
            groups["Other changes"].append(line)
    lines = [
        f"# NodCord v{version}",
        "",
        f"![NodCord v{version} - {title}]"
        "(https://raw.githubusercontent.com/VectoDE/NodCord/main"
        f"/docs/releases/banners/v{version}.png)",
        "",
        f"## {title}",
        "",
        "Automated weekly release: new changes landed on `main` since "
        f"`{base}`, so this version was created automatically with "
        "semantic versioning derived from the commits below "
        f"(bump: {planned['bump']}). The notes list the real commit "
        "titles in that range; nothing was added or invented.",
        "",
    ]
    for heading, items in groups.items():
        if items:
            lines.extend([f"## {heading}", "", *items, ""])
    lines.extend(
        [
            "## Artifact",
            "",
            "npm tarball with SHA256 checksum, the banner PNG and the "
            "automatic source archive are attached as release assets.",
            "",
        ]
    )
    return "\n".join(lines)


def set_json_version(path: Path, version: str) -> None:
    """Replace version fields in place, preserving file formatting."""
    text = path.read_text(encoding="utf-8")
    text, count = re.subn(
        r'("version"\s*:\s*")[^"]+(")', rf"\g<1>{version}\g<2>", text, count=1
    )
    if count != 1:
        raise ValueError(f"no version field found in {path}")
    if path.name == "package-lock.json":
        # The root package entry mirrors the top-level version.
        text, count = re.subn(
            r'("packages"\s*:\s*\{\s*""\s*:\s*\{[^}]*?"version"\s*:\s*")[^"]+(")',
            rf"\g<1>{version}\g<2>",
            text,
            count=1,
            flags=re.DOTALL,
        )
        if count != 1:
            raise ValueError(f"no root package version found in {path}")
    path.write_text(text, encoding="utf-8")


def prepare(root: Path, planned: dict) -> None:
    version = planned["next_version"]
    for name in ("package.json", "package-lock.json"):
        path = root / name
        if path.exists():
            set_json_version(path, version)
    changelog = root / "CHANGELOG.md"
    if changelog.exists():
        text = changelog.read_text(encoding="utf-8")
        if "## [Unreleased]" not in text:
            raise ValueError("CHANGELOG.md has no [Unreleased] section")
        today = date.today().isoformat()
        # If [Unreleased] is empty, seed it with the real changes so
        # the released section is never blank.
        section = text.split("## [Unreleased]", 1)[1]
        next_heading = section.find("\n## [")
        body = section[:next_heading] if next_heading != -1 else section
        seed = ""
        if not body.strip():
            items = "\n".join(
                f"- {clean_subject(s)}" for s in planned["worthy_commits"]
            )
            seed = f"\n\n### Changed\n\n{items}"
        text = text.replace(
            "## [Unreleased]",
            f"## [Unreleased]\n\n## [{version}] - {today}{seed}",
            1,
        )
        changelog.write_text(text, encoding="utf-8")
    notes_path = root / planned["notes_path"]
    notes_path.parent.mkdir(parents=True, exist_ok=True)
    notes_path.write_text(notes_text(planned), encoding="utf-8")
    print(f"Prepared v{version}: package, changelog, {notes_path}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("mode", choices=["plan", "notes", "prepare"])
    parser.add_argument("--root", type=Path, default=Path("."))
    parser.add_argument("--out", type=Path)
    parser.add_argument(
        "--json",
        action="store_true",
        help="print the plan as JSON (the plan mode always does)",
    )
    args = parser.parse_args()
    try:
        planned = plan(args.root)
        if args.mode == "plan":
            print(json.dumps(planned, indent=2))
            return 0
        if not planned["release"]:
            print(f"No release: {planned['reason']}")
            return 0
        if args.mode == "notes":
            text = notes_text(planned)
            if args.out:
                args.out.write_text(text, encoding="utf-8")
            else:
                print(text)
            return 0
        prepare(args.root, planned)
        return 0
    except (ValueError, subprocess.CalledProcessError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
