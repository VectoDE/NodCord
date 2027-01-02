# Release chain 0.1.0-0.9.9 plus 1.0.0-beta.1

This directory holds the release assets for the complete, gap-free
version chain. All 91 releases are published: `v0.9.9` is the only
release marked as latest and `v1.0.0-beta.1` is published as a
pre-release.

- `notes/` - 91 English release notes, one file per version
  (0.1.0-0.9.9 and 1.0.0-beta.1). The published release notes match
  these files.
- `manifest.json` / `manifest.csv` - 91 rows (one per version) with tag,
  release title, banner title, notes file, banner file and raw URL,
  exact target commit and date, segment size, pre-release flag, latest
  flag and status.
- `banners/` - banner titles (`titles.json`, 91 entries) and the 91
  banner PNGs (1600x500, version and title on every banner). Every
  release embeds its banner and carries it as a release asset.

Every version except `v0.4.7` is a retroactive milestone assigned to a
contiguous segment of real commits; the notes label this honestly, list
the real commit titles of their segment and claim no change that is not
in those commits. Milestones get no npm artefact because the package
version at those commits differs; only the automatic source archive
plus the banner PNG as release asset. `v0.4.7` was already live before
the chain and was updated in place to the same standard; its tag and
target commit are unchanged.
