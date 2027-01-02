#!/usr/bin/env python3
"""Fail a workflow run that produced any annotation.

Owner rule: a workflow must not finish green while it emitted warnings
or errors. GitHub turns workflow commands and many action messages into
check-run annotations with a level of notice, warning or failure, but a
warning annotation alone does not fail the run. This script is the final
gate job of every caller workflow: it reads every job of the current run
through the REST API and fails when any job carries an annotation of any
level, or when a needed job did not succeed.

Usage (inside GitHub Actions):
    python3 .github/scripts/check-run-annotations.py \
        --repo OWNER/REPO --run-id RUN_ID \
        --needs-result success [--needs-result skipped] [--allow-skipped]

--needs-result may be repeated, once per needed job; every result is
checked, so a failed job cannot hide behind a later skipped one.
--repo and --run-id fall back to GITHUB_REPOSITORY and GITHUB_RUN_ID.
Environment: GH_TOKEN must be set.
The gate job needs actions: read and checks: read permissions. Any API
error fails the gate; nothing is treated as "probably fine".
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys


def gh_api(path: str) -> object:
    result = subprocess.run(
        ["gh", "api", "--paginate", "--slurp", path],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        print(result.stdout)
        print(result.stderr, file=sys.stderr)
        raise SystemExit(
            f"ERROR: GitHub API call failed for {path} "
            f"(exit {result.returncode}); annotation gate cannot pass."
        )
    return json.loads(result.stdout)


def paged_items(path: str, key: str | None) -> list:
    pages = gh_api(path)
    items: list = []
    for page in pages:  # type: ignore[union-attr]
        if key is None:
            items.extend(page)
        else:
            items.extend(page.get(key, []))
    return items


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--repo",
        help="repository as OWNER/REPO (default: GITHUB_REPOSITORY)",
    )
    parser.add_argument(
        "--run-id",
        help="workflow run id (default: GITHUB_RUN_ID)",
    )
    parser.add_argument(
        "--needs-result",
        action="append",
        required=True,
        help=(
            "result of one needed job: success, failure, cancelled or "
            "skipped; repeat once per needed job"
        ),
    )
    parser.add_argument(
        "--allow-skipped",
        action="store_true",
        help="a skipped needed job is a documented conditional no-op",
    )
    args = parser.parse_args()

    repo = args.repo or os.environ["GITHUB_REPOSITORY"]
    run_id = args.run_id or os.environ["GITHUB_RUN_ID"]

    problems: list[str] = []
    for result in args.needs_result:
        if result != "success" and not (
            args.allow_skipped and result == "skipped"
        ):
            problems.append(
                f"needed job result is {result!r}, not 'success'"
            )

    jobs = paged_items(
        f"repos/{repo}/actions/runs/{run_id}/jobs?per_page=100", "jobs"
    )
    if not jobs:
        problems.append("no jobs found for this run; refusing to pass")

    annotation_count = 0
    for job in jobs:
        job_id = job["id"]
        job_name = job.get("name", str(job_id))
        annotations = paged_items(
            f"repos/{repo}/check-runs/{job_id}/annotations?per_page=100",
            None,
        )
        for annotation in annotations:
            annotation_count += 1
            level = annotation.get("annotation_level", "unknown")
            path = annotation.get("path", "")
            line = annotation.get("start_line", "")
            message = (annotation.get("message") or "").strip()
            title = (annotation.get("title") or "").strip()
            problems.append(
                f"job {job_name!r}: {level} annotation "
                f"{path}:{line} {title} {message}".strip()
            )

    print(
        f"Annotation gate: {len(jobs)} job(s) checked, "
        f"{annotation_count} annotation(s) found, "
        f"needs results: {', '.join(args.needs_result)}."
    )
    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        print(
            "ERROR: warnings, notices and errors must fail the run. "
            "Fix the cause of every annotation above; do not suppress it.",
            file=sys.stderr,
        )
        return 1
    print("Annotation gate clean: no notice, warning or failure annotations.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
