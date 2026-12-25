#!/usr/bin/env python3
"""Keep GitHub Discussions current without manual posting.

Modes:
  announce-release  Create one Announcements discussion per published
                    release (deduplicated by exact title). Release data
                    comes from environment variables set by the workflow
                    from the release event, never from user input.
  mark-stale        Label discussions with no activity for more than
                    --days days as stale and leave one explanatory
                    comment. Announcements and locked discussions are
                    exempt. Nothing is closed or locked automatically.

Authentication is the workflow GITHUB_TOKEN with discussions: write.
Use --dry-run to print what would happen without writing.
"""

import argparse
import json
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

API = "https://api.github.com/graphql"
STALE_MARKER = "<!-- discussions-automation:stale -->"
ANNOUNCEMENTS = "Announcements"


def graphql(token: str, query: str, variables: dict) -> dict:
    request = urllib.request.Request(
        API,
        data=json.dumps({"query": query, "variables": variables}).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "nodcord-discussions-automation",
        },
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        payload = json.load(response)
    if payload.get("errors"):
        raise RuntimeError(f"GraphQL errors: {payload['errors']}")
    return payload["data"]


def repository_context(token: str, owner: str, repo: str) -> dict:
    data = graphql(
        token,
        """
        query($owner: String!, $repo: String!) {
          repository(owner: $owner, name: $repo) {
            id
            hasDiscussionsEnabled
            discussionCategories(first: 25) {
              nodes { id name slug isAnswerable }
            }
            labels(first: 100) { nodes { id name } }
          }
        }
        """,
        {"owner": owner, "repo": repo},
    )
    repository = data["repository"]
    if not repository["hasDiscussionsEnabled"]:
        raise RuntimeError(
            "Discussions are not enabled for this repository; enable them "
            "in Settings -> General -> Features -> Discussions first."
        )
    return repository


def announce_release(token: str, owner: str, repo: str, dry_run: bool) -> int:
    tag = os.environ["RELEASE_TAG"]
    name = os.environ.get("RELEASE_NAME") or tag
    url = os.environ["RELEASE_URL"]
    notes = (os.environ.get("RELEASE_BODY") or "").strip()
    title = f"[Announcement] NodCord {name} released"

    repository = repository_context(token, owner, repo)
    category = next(
        (c for c in repository["discussionCategories"]["nodes"]
         if c["name"] == ANNOUNCEMENTS),
        None,
    )
    if category is None:
        raise RuntimeError(
            "Discussion category 'Announcements' does not exist; create it "
            "in the Discussions tab (announcement format) first."
        )

    existing = graphql(
        token,
        """
        query($query: String!) {
          search(query: $query, type: DISCUSSION, first: 10) {
            nodes { ... on Discussion { title url } }
          }
        }
        """,
        {"query": f"repo:{owner}/{repo} in:title \"{title}\""},
    )
    for node in existing["search"]["nodes"]:
        if node.get("title") == title:
            print(f"announcement already exists, skipping: {node['url']}")
            return 0

    body = (
        f"NodCord {name} is available.\n\n"
        f"- Release notes and downloads: {url}\n"
        f"- Changelog: https://github.com/{owner}/{repo}/wiki/Changelog\n"
        f"- Website: https://nodcord.uplytech.de\n\n"
    )
    if notes:
        body += f"## Release notes\n\n{notes}\n\n"
    body += (
        "Questions about this release belong in the Q&A category, "
        "feature ideas in Ideas, and bugs in issues with the matching "
        "template. Security vulnerabilities are reported privately "
        "through the Security tab."
    )
    if dry_run:
        print(f"dry run: would create discussion '{title}' in Announcements")
        return 0
    created = graphql(
        token,
        """
        mutation($repo: ID!, $category: ID!, $title: String!, $body: String!) {
          createDiscussion(input: {
            repositoryId: $repo, categoryId: $category,
            title: $title, body: $body
          }) { discussion { url } }
        }
        """,
        {"repo": repository["id"], "category": category["id"],
         "title": title, "body": body},
    )
    print(f"announcement created: {created['createDiscussion']['discussion']['url']}")
    return 0


def mark_stale(token: str, owner: str, repo: str, days: int, dry_run: bool) -> int:
    repository = repository_context(token, owner, repo)
    stale_label = next(
        (label for label in repository["labels"]["nodes"]
         if label["name"] == "stale"),
        None,
    )
    if stale_label is None:
        raise RuntimeError(
            "Label 'stale' does not exist; create it once so stale "
            "discussions can be marked."
        )
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    cursor = None
    marked = 0
    while True:
        data = graphql(
            token,
            """
            query($owner: String!, $repo: String!, $cursor: String) {
              repository(owner: $owner, name: $repo) {
                discussions(first: 50, after: $cursor,
                            orderBy: {field: UPDATED_AT, direction: ASC}) {
                  pageInfo { hasNextPage endCursor }
                  nodes {
                    id number title url updatedAt locked
                    category { name }
                    labels(first: 20) { nodes { name } }
                    comments(first: 50) { nodes { body } }
                  }
                }
              }
            }
            """,
            {"owner": owner, "repo": repo, "cursor": cursor},
        )
        page = data["repository"]["discussions"]
        for discussion in page["nodes"]:
            updated = datetime.fromisoformat(
                discussion["updatedAt"].replace("Z", "+00:00"))
            if updated >= cutoff:
                print(f"stale scan done, {marked} discussion(s) marked")
                return 0
            if discussion["locked"] or discussion["category"]["name"] == ANNOUNCEMENTS:
                continue
            label_names = {label["name"] for label in discussion["labels"]["nodes"]}
            already_commented = any(
                STALE_MARKER in comment["body"]
                for comment in discussion["comments"]["nodes"]
            )
            if "stale" in label_names and already_commented:
                continue
            print(f"stale: {discussion['url']} (updated {discussion['updatedAt']})")
            marked += 1
            if dry_run:
                continue
            if "stale" not in label_names:
                graphql(
                    token,
                    """
                    mutation($labelable: ID!, $label: ID!) {
                      addLabelsToLabelable(input: {
                        labelableId: $labelable, labelIds: [$label]
                      }) { clientMutationId }
                    }
                    """,
                    {"labelable": discussion["id"], "label": stale_label["id"]},
                )
            if not already_commented:
                graphql(
                    token,
                    """
                    mutation($discussion: ID!, $body: String!) {
                      addDiscussionComment(input: {
                        discussionId: $discussion, body: $body
                      }) { clientMutationId }
                    }
                    """,
                    {"discussion": discussion["id"], "body": (
                        f"{STALE_MARKER}\n"
                        f"This discussion has had no activity for {days} days "
                        "and is marked stale. It stays open: please add the "
                        "current status, mark an answer if the question is "
                        "solved, or close it if it no longer applies. "
                        "Current documentation: "
                        f"https://github.com/{owner}/{repo}/wiki"
                    )},
                )
        if not page["pageInfo"]["hasNextPage"]:
            break
        cursor = page["pageInfo"]["endCursor"]
    print(f"stale scan done, {marked} discussion(s) marked")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["announce-release", "mark-stale"])
    parser.add_argument("--days", type=int, default=90)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    slug = os.environ.get("GITHUB_REPOSITORY", "")
    if not token or "/" not in slug:
        print("GH_TOKEN and GITHUB_REPOSITORY are required", file=sys.stderr)
        return 2
    owner, repo = slug.split("/", 1)
    if args.mode == "announce-release":
        return announce_release(token, owner, repo, args.dry_run)
    return mark_stale(token, owner, repo, args.days, args.dry_run)


if __name__ == "__main__":
    raise SystemExit(main())
