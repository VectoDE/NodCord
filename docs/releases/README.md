# Release chain 0.1.0-0.9.9 plus 1.0.0-beta.1

This directory holds the prepared release assets for the complete,
gap-free version chain tracked in #195:

- `notes/` - 90 English release-notes drafts, one file per missing
  version (0.1.0-0.4.6, 0.4.8-0.9.9 and 1.0.0-beta.1). The live release
  `v0.4.7` intentionally has no draft and is not overwritten; only its
  banner is added to its notes and as a release asset.
- `manifest.json` / `manifest.csv` - 91 rows (one per version) with tag,
  release title, banner title, notes file, banner file and raw URL,
  exact target commit and date, segment size, pre-release flag, latest
  flag and status.
- `banners/` - banner titles (`titles.json`, 91 entries) and, once
  uploaded, the 91 banner PNGs (1600x500, version and title on every
  banner, #196). The PNG files are binary and are added in a separate
  upload step; until then the raw banner URLs embedded in the notes do
  not resolve yet, which every notes draft states in its
  pre-publication checklist.

Every version except the live `v0.4.7` is a retroactive milestone
assigned to a contiguous segment of real commits; the notes label this
honestly, list the real commit titles of their segment and claim no
change that is not in those commits. Milestones get no npm artefact
because the package version at those commits differs; only the
automatic source archive plus the banner PNG as release asset.

Publication order: ascending, `v0.9.9` is the only release marked as
latest, and `v1.0.0-beta.1` is published last as a pre-release after
the beta gate in #138 passes. If `main` moves before the gate passes,
update the beta target and its segment in the manifest and notes
first.
