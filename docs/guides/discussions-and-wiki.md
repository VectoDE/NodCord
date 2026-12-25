# Discussions and wiki

GitHub Discussions and the GitHub Wiki are kept current automatically.
This page is the operating manual: where content lives, which
automation publishes it, and the one-time settings only the owner can
switch on in the browser.

## Wiki

- Source of truth: `docs/wiki/` in this repository (Home, Installation,
  Configuration, Architecture, API, Discord-Bot, Web-Client,
  Translation-and-Privacy, Deployment-and-Operations, Development,
  Testing-and-Quality, Security, FAQ, Contributing, plus `_Sidebar`
  and `_Footer`).
- The Changelog wiki page is generated from `CHANGELOG.md` on every
  sync, so the release history in the wiki cannot drift.
- The `Publish Wiki` workflow (`.github/workflows/wiki.yml`) validates
  the pages with `.github/scripts/sync-wiki.py --check` (required
  pages, sidebar links, internal wiki links, production domain
  `nodcord.uplytech.de`, BSD 3-Clause licence, no emojis, no tracker
  references) and then mirrors them into the wiki repository.
- Triggers: push to `main` touching `docs/wiki/**`, `CHANGELOG.md`,
  the sync script or the workflow; a weekly scheduled run repairs
  drift; manual dispatch is always possible.
- Never edit pages in the wiki web editor. The next sync overwrites
  manual edits and deletes pages that are not in `docs/wiki/`.
- One-time setup: enable the Wiki feature in the repository settings
  and create the first page once in the web UI. That creates the wiki
  git storage; after that the workflow token (`contents: write`) is
  enough and no secret is needed.

## Discussions

Categories and their purpose:

| Category      | Format                | Purpose                                             |
| ------------- | --------------------- | --------------------------------------------------- |
| Announcements | Announcement          | Release announcements, created automatically        |
| Q&A           | Question and answer   | User questions; mark the accepted answer            |
| Ideas         | Open-ended            | Feature ideas before they become issues             |
| General       | Open-ended            | Everything else                                     |
| Show and tell | Open-ended            | Community showcases                                 |
| Polls         | Poll                  | Community votes                                     |

- Discussion forms live in `.github/DISCUSSION_TEMPLATE/` (`q-and-a`,
  `ideas`, `announcements`); the file name must match the category
  slug, otherwise the form does not attach.
- The `Discussions Automation` workflow
  (`.github/workflows/discussions.yml`) runs
  `.github/scripts/discussions-automation.py`:
  - on every published release it creates exactly one announcement
    discussion (deduplicated by title) with release notes, changelog
    and website links;
  - weekly it labels discussions without activity for 90 days as
    `stale` and leaves one explanatory comment. Announcements and
    locked discussions are exempt, and nothing is closed or locked
    automatically.
- Manual runs offer a dry-run mode that only prints what would happen.
- Bugs belong in issues, security vulnerabilities in private reports
  through the Security tab, never in Discussions.
- One-time setup: enable Discussions in the repository settings,
  create the categories above with the stated formats, and make sure
  the `stale` label exists.

## Keeping content current

- Documentation changes land in `docs/` and `docs/wiki/` in the same
  pull request as the code change; the wiki sync and the release
  announcement then publish them without extra steps.
- Outdated wiki content is caught three ways: the sync validation
  rejects the old domain, a wrong licence and tracker references; the
  weekly external link check in the Maintenance workflow covers
  `docs/**/*.md`; and stale discussions are marked instead of silently
  rotting.
- The canonical website is <https://nodcord.uplytech.de>.
