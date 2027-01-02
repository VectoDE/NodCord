#!/usr/bin/env python3
"""Tests for .github/scripts/weekly-release.py against temporary git repos.

Run: python3 -m unittest discover -s scripts/tests -v
"""

from __future__ import annotations

import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / ".github" / "scripts" / "weekly-release.py"
spec = importlib.util.spec_from_file_location("weekly_release", SCRIPT)
weekly = importlib.util.module_from_spec(spec)
spec.loader.exec_module(weekly)


def git(root: Path, *args: str) -> None:
    subprocess.run(
        ["git", *args], cwd=root, check=True, capture_output=True, text=True
    )


class RepoCase(unittest.TestCase):
    def make_repo(self, version: str, tag: str | None = None) -> Path:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        git(root, "init", "-q", "-b", "main")
        git(root, "config", "user.email", "test@example.invalid")
        git(root, "config", "user.name", "Test")
        (root / "package.json").write_text(
            json.dumps({"name": "nodcord", "version": version}, indent=2) + "\n"
        )
        (root / "package-lock.json").write_text(
            json.dumps(
                {
                    "name": "nodcord",
                    "version": version,
                    "packages": {"": {"name": "nodcord", "version": version}},
                },
                indent=2,
            )
            + "\n"
        )
        (root / "CHANGELOG.md").write_text(
            "# Changelog\n\n## [Unreleased]\n\n## [0.1.0] - 2026-01-01\n"
        )
        git(root, "add", "-A")
        git(root, "commit", "-qm", "chore: initial")
        if tag:
            git(root, "tag", tag)
        return root

    def commit(self, root: Path, subject: str, body: str = "") -> None:
        marker = root / "marker.txt"
        marker.write_text(marker.read_text() + subject + "\n" if marker.exists() else subject + "\n")
        git(root, "add", "-A")
        args = ["commit", "-qm", subject]
        if body:
            args += ["-m", body]
        git(root, *args)


class PlanTest(RepoCase):
    def test_feat_is_minor_after_stable(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(root, "feat(bot): add a command")
        plan = weekly.plan(root)
        self.assertTrue(plan["release"])
        self.assertEqual(plan["next_version"], "1.3.0")
        self.assertEqual(plan["bump"], "minor")
        self.assertFalse(plan["prerelease"])

    def test_fix_is_patch(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(root, "fix(api): handle empty input")
        plan = weekly.plan(root)
        self.assertEqual(plan["next_version"], "1.2.4")
        self.assertEqual(plan["bump"], "patch")

    def test_breaking_subject_is_major_after_stable(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(root, "feat(api)!: remove legacy endpoint")
        plan = weekly.plan(root)
        self.assertEqual(plan["next_version"], "2.0.0")
        self.assertEqual(plan["bump"], "major")

    def test_breaking_footer_is_major_after_stable(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(
            root,
            "fix(config): rename a setting",
            "BREAKING CHANGE: the old setting name no longer works.",
        )
        plan = weekly.plan(root)
        self.assertEqual(plan["next_version"], "2.0.0")
        self.assertEqual(len(plan["breaking_commits"]), 1)

    def test_breaking_before_1_0_is_minor(self):
        root = self.make_repo("0.9.9", "v0.9.9")
        self.commit(root, "feat!: change command behaviour")
        plan = weekly.plan(root)
        self.assertEqual(plan["next_version"], "0.10.0")
        self.assertEqual(plan["bump"], "major")

    def test_feat_before_1_0_is_minor(self):
        root = self.make_repo("0.9.9", "v0.9.9")
        self.commit(root, "feat: add a command")
        self.assertEqual(weekly.plan(root)["next_version"], "0.10.0")

    def test_docs_and_ci_only_means_no_release(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(root, "docs: fix a typo")
        self.commit(root, "ci: pin an action")
        self.commit(root, "chore(deps): bump left-pad from 1.0.0 to 1.0.1")
        plan = weekly.plan(root)
        self.assertFalse(plan["release"])
        self.assertIn("no release", plan["reason"])

    def test_no_commits_means_no_release(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        plan = weekly.plan(root)
        self.assertFalse(plan["release"])
        self.assertIn("no new commits", plan["reason"])

    def test_dependency_major_jump_is_patch_worthy(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(root, "chore(deps): bump connect-redis from 9.0.0 to 11.0.0")
        plan = weekly.plan(root)
        self.assertTrue(plan["release"])
        self.assertEqual(plan["next_version"], "1.2.4")

    def test_prerelease_line_continues_with_next_beta(self):
        root = self.make_repo("1.0.0-beta.1", "v1.0.0-beta.1")
        git(root, "tag", "v0.9.9")
        self.commit(root, "feat(bot): bilingual commands")
        self.commit(root, "fix: correct a domain")
        plan = weekly.plan(root)
        self.assertTrue(plan["release"])
        self.assertEqual(plan["base_tag"], "v1.0.0-beta.1")
        self.assertEqual(plan["next_version"], "1.0.0-beta.2")
        self.assertTrue(plan["prerelease"])
        self.assertEqual(plan["latest_stable_tag"], "v0.9.9")

    def test_package_ahead_graduates_to_stable(self):
        root = self.make_repo("1.0.0-beta.1", "v1.0.0-beta.1")
        self.commit(root, "feat(bot): bilingual commands")
        package = json.loads((root / "package.json").read_text())
        package["version"] = "1.0.0"
        (root / "package.json").write_text(json.dumps(package, indent=2) + "\n")
        plan = weekly.plan(root)
        self.assertTrue(plan["release"])
        self.assertEqual(plan["next_version"], "1.0.0")
        self.assertFalse(plan["prerelease"])

    def test_title_strips_pull_request_reference(self):
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(root, "feat(bot): bilingual commands (" + "#" + "1234)")
        plan = weekly.plan(root)
        self.assertEqual(plan["title"], "Bilingual commands")
        notes = weekly.notes_text(plan)
        self.assertNotIn("#" + "1234", notes)
        self.assertIn("banners/v1.3.0.png", notes)

    def test_semver_ordering(self):
        versions = ["1.0.0", "1.0.0-beta.2", "0.9.9", "1.0.0-beta.10", "1.0.0-beta.1"]
        self.assertEqual(
            sorted(versions, key=weekly.semver_key),
            ["0.9.9", "1.0.0-beta.1", "1.0.0-beta.2", "1.0.0-beta.10", "1.0.0"],
        )


class CliTest(RepoCase):
    def test_plan_json_flag_is_accepted(self):
        # The weekly workflow invokes exactly this command line; an
        # unknown --json flag made argparse exit with code 2 and the
        # scheduled run fail before any planning happened.
        root = self.make_repo("1.2.3", "v1.2.3")
        self.commit(root, "fix(api): handle empty input")
        result = subprocess.run(
            [
                "python3",
                str(SCRIPT),
                "plan",
                "--json",
                "--root",
                str(root),
            ],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        plan = json.loads(result.stdout)
        self.assertTrue(plan["release"])
        self.assertEqual(plan["next_version"], "1.2.4")


class PrepareTest(RepoCase):
    def test_prepare_bumps_versions_and_changelog(self):
        root = self.make_repo("1.0.0-beta.1", "v1.0.0-beta.1")
        self.commit(root, "feat(bot): bilingual commands")
        plan = weekly.plan(root)
        weekly.prepare(root, plan)
        package = json.loads((root / "package.json").read_text())
        lock = json.loads((root / "package-lock.json").read_text())
        self.assertEqual(package["version"], "1.0.0-beta.2")
        self.assertEqual(lock["version"], "1.0.0-beta.2")
        self.assertEqual(lock["packages"][""]["version"], "1.0.0-beta.2")
        changelog = (root / "CHANGELOG.md").read_text()
        self.assertIn("## [Unreleased]\n\n## [1.0.0-beta.2] - ", changelog)
        self.assertIn("bilingual commands", changelog)
        notes = (root / plan["notes_path"]).read_text()
        self.assertIn("# NodCord v1.0.0-beta.2", notes)


if __name__ == "__main__":
    unittest.main()
