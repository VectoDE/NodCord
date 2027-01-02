#!/usr/bin/env python3
"""Tests for .github/scripts/check-run-annotations.py argument handling.

The caller workflows pass --repo, --run-id and one --needs-result per
needed job. The script must accept exactly that command line and must
check every result, so a failed job cannot hide behind a skipped one.

Run: python3 -m unittest discover -s scripts/tests -v
"""

from __future__ import annotations

import importlib.util
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

SCRIPT = (
    Path(__file__).resolve().parents[2]
    / ".github"
    / "scripts"
    / "check-run-annotations.py"
)
spec = importlib.util.spec_from_file_location("check_run_annotations", SCRIPT)
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


def fake_paged_items(path, key):
    if key == "jobs":
        return [{"id": 1, "name": "Prepare"}, {"id": 2, "name": "Publish"}]
    return []


class GateTest(unittest.TestCase):
    def run_gate(self, argv):
        with (
            mock.patch.object(sys, "argv", ["check-run-annotations.py", *argv]),
            mock.patch.object(gate, "paged_items", side_effect=fake_paged_items),
            mock.patch.dict(os.environ, {}, clear=True),
        ):
            return gate.main()

    def test_caller_arguments_are_accepted(self):
        code = self.run_gate(
            [
                "--repo",
                "VectoDE/NodCord",
                "--run-id",
                "123",
                "--needs-result",
                "success",
                "--needs-result",
                "skipped",
                "--allow-skipped",
            ]
        )
        self.assertEqual(code, 0)

    def test_failed_job_cannot_hide_behind_skipped_job(self):
        code = self.run_gate(
            [
                "--repo",
                "VectoDE/NodCord",
                "--run-id",
                "123",
                "--needs-result",
                "failure",
                "--needs-result",
                "skipped",
                "--allow-skipped",
            ]
        )
        self.assertEqual(code, 1)

    def test_skipped_job_fails_without_allow_skipped(self):
        code = self.run_gate(
            [
                "--repo",
                "VectoDE/NodCord",
                "--run-id",
                "123",
                "--needs-result",
                "skipped",
            ]
        )
        self.assertEqual(code, 1)


if __name__ == "__main__":
    unittest.main()
