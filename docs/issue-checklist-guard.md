# Issue Checklist Guard

Blocker: pushing `.github/workflows/issue-checklist-guard.yml` via the GitHub App/connector failed (see PR description for the exact error, expected 403 workflow permission). The owner must add the workflow file below at that path, or grant the app workflow permission and re-run. Until then this document is the complete, ready-to-install automation.

Rule: no closed issue may contain unchecked task-list items; the guard reopens such issues with a comment listing the open items, on close and in a daily sweep.

```yaml
name: Issue Checklist Guard

# Rule: no closed issue may contain unchecked task-list items.
# If an issue is closed with open checkboxes, this workflow reopens it and
# explains why. A daily sweep also catches issues closed before this guard
# existed (or while it was disabled).

on:
  issues:
    types: [closed]
  schedule:
    - cron: "17 5 * * *"
  workflow_dispatch:

permissions:
  contents: read
  issues: write

concurrency:
  group: issue-checklist-guard-${{ github.event.issue.number || 'sweep' }}
  cancel-in-progress: false

jobs:
  guard:
    name: Reopen closed issues with unchecked tasks
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Check closed issues for unchecked checkboxes
        env:
          GH_TOKEN: ${{ github.token }}
          GH_REPO: ${{ github.repository }}
          EVENT_NAME: ${{ github.event_name }}
          ISSUE_NUMBER: ${{ github.event.issue.number }}
        run: |
          python3 - <<'PY'
          import json
          import os
          import re
          import subprocess
          import sys

          repo = os.environ["GH_REPO"]
          event = os.environ.get("EVENT_NAME", "")
          issue_number = os.environ.get("ISSUE_NUMBER", "").strip()

          def gh(*args, check=True):
              result = subprocess.run(
                  ["gh", "api", *args], capture_output=True, text=True
              )
              if check and result.returncode != 0:
                  print(result.stdout)
                  print(result.stderr, file=sys.stderr)
                  raise SystemExit(result.returncode)
              return result

          def unchecked_items(body):
              # Ignore fenced code blocks: example checkboxes in docs or
              # templates are not tasks.
              text = re.sub(r"```.*?```", "", body or "", flags=re.DOTALL)
              text = re.sub(r"~~~.*?~~~", "", text, flags=re.DOTALL)
              return re.findall(r"(?m)^\s*[-*+]\s+\[ \]\s+(.+?)\s*$", text)

          def reopen(issue):
              items = unchecked_items(issue.get("body"))
              if not items:
                  return False
              number = issue["number"]
              listing = "\n".join(f"- [ ] {item}" for item in items)
              comment = (
                  "Reopened automatically by the Issue Checklist Guard: "
                  "this issue was closed while task-list items were still "
                  "unchecked.\n\n"
                  f"Open items:\n{listing}\n\n"
                  "Please complete and check off every item (or remove items "
                  "that are genuinely obsolete, with a note explaining why) "
                  "before closing this issue again."
              )
              gh(
                  "--method", "POST",
                  f"repos/{repo}/issues/{number}/comments",
                  "-f", f"body={comment}",
              )
              gh(
                  "--method", "PATCH",
                  f"repos/{repo}/issues/{number}",
                  "-f", "state=open",
              )
              print(f"Reopened #{number}: {len(items)} unchecked item(s).")
              return True

          reopened = 0
          if event == "issues" and issue_number:
              issue = json.loads(
                  gh(f"repos/{repo}/issues/{issue_number}").stdout
              )
              # Pull requests are not issues for this rule.
              if "pull_request" not in issue and issue.get("state") == "closed":
                  reopened += bool(reopen(issue))
          else:
              page = 1
              while True:
                  issues = json.loads(gh(
                      f"repos/{repo}/issues"
                      f"?state=closed&per_page=100&page={page}"
                  ).stdout)
                  if not issues:
                      break
                  for issue in issues:
                      if "pull_request" in issue:
                          continue
                      reopened += bool(reopen(issue))
                  if len(issues) < 100:
                      break
                  page += 1

          print(f"Done. Reopened {reopened} issue(s).")
          PY
```
