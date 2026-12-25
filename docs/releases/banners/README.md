# Release banners

Every release gets a banner with its version and release title, in the
style of the NodCord banner from `public/branding/nodcord-banner.svg`:

- Format: PNG, 1600 x 500 px (like the branding banner), RGB
- Background: dark blue-grey (`#0B0F14` to `#141B24`) with a fine grid,
  cyan glow at the top right, orange glow at the bottom left
- Accents: cyan `#35C5E3` and orange `#F5A623`, a two-colour "N" mark
  (cyan above, orange below a diagonal), node network on the right
- Typography: bold sans for the version, regular sans for the title.
  Version and title are set and measured by the script, never generated
  as part of an image. If a title does not fit in at most two lines, the
  script fails with an error instead of cutting text off.

## Inventory

`titles.json` is the manifest of the 0.1.0 to 0.9.9 chain plus
1.0.0-beta.1 (91 entries with version, title and kind). The finished
banner `v<version>.png` for every version belongs here; adding the 91
PNG files is open in #196, until then `banner:release` generates them
locally.

- All titles in `titles.json` and on the banners are English (generator
  pill `MILESTONE` / `RELEASE` / `PRE-RELEASE`).
- 0.1.0-0.4.6 deliberately carry the generic title "Retroactive
  milestone" and the kind `milestone`: these are milestone tags set in
  hindsight on contiguous sections of the real Git history before the
  existing release, so the banner does not claim a specific change.
- 0.4.7 is the existing release ("Baseline before the changelog").
- 0.4.8-0.9.9 are likewise assigned in hindsight to contiguous sections
  of real commits after v0.4.7; their English titles are derived from
  the respective lead commit, not a planned future scope. If an
  assignment changes, the title in `titles.json` is corrected and the
  banner regenerated.
- 1.0.0-beta.1 is marked as `prerelease` (orange "PRE-RELEASE" pill
  instead of "RELEASE").

## Generating

Requirements: Python 3.10 or newer, Pillow
(`python3 -m pip install pillow`) and a bold sans font (Noto Sans,
DejaVu Sans, Liberation Sans or Roboto; the script searches the usual
paths and accepts `NODCORD_BANNER_FONT_BOLD` /
`NODCORD_BANNER_FONT_REGULAR` as overrides).

```bash
# Regenerate all 91 banners from the manifest
python3 .github/scripts/generate-release-banner.py --all

# A single (future) release; version otherwise from package.json
python3 .github/scripts/generate-release-banner.py --title "Security fixes"
python3 .github/scripts/generate-release-banner.py --version 1.0.0 \
  --title "First stable release"

# QA: check manifest chain, dimensions, file sizes and text fit
python3 .github/scripts/generate-release-banner.py --check
```

For future releases after 1.0.0-beta.1 the same process applies:
generate the banner in the release PR, check it in under
`docs/releases/banners/v<version>.png`, embed it in the release notes
and attach it as an artefact. New versions are not added to the
0.1.0-0.9.9 chain manifest; `--check` verifies exactly that chain.

## Embedding in release notes

The banner is the first line under the release-notes heading. Because
the file lives on `main`, the raw URL also works for retroactive
releases whose tag points at an old commit:

```markdown
![NodCord v0.4.8 - Bump baseline-browser-mapping from 2.8.20 to 2.11.38](https://raw.githubusercontent.com/VectoDE/NodCord/main/docs/releases/banners/v0.4.8.png)
```

The PNG file is also attached as a release artefact, for example:

```bash
gh release create v0.4.8 artifacts/*.tgz \
  docs/releases/banners/v0.4.8.png \
  --title v0.4.8 --notes-file docs/releases/v0.4.8.md --verify-tag
```

For retroactive milestones there is no npm artefact, but the banner is
attached anyway:

```bash
gh release create v0.1.0 docs/releases/banners/v0.1.0.png \
  --target <SHA> --title v0.1.0 \
  --notes-file releases/notes/v0.1.0.md
```

So that future releases get the banner automatically, the release
workflow (`.github/workflows/release.yml`) should attach the tag's
banner file as an additional artefact and use the notes file instead of
only generated notes, along these lines:

```yaml
- name: Publish GitHub release
  env:
    GH_TOKEN: ${{ github.token }}
  run: |
    gh release create "$GITHUB_REF_NAME" \
      "${{ steps.pack.outputs.tarball }}" \
      "docs/releases/banners/${GITHUB_REF_NAME}.png" \
      --title "$GITHUB_REF_NAME" \
      --notes-file "docs/releases/${GITHUB_REF_NAME}.md" \
      --verify-tag
```

## QA

- [x] 91 banners generated (0.1.0-0.9.9 and 1.0.0-beta.1), no duplicates
- [x] Automatic check (`--check`): manifest matches the chain exactly,
      all files 1600 x 500 px RGB, version and title fit the text area
      (font size is reduced if needed, abort instead of cutting off)
- [x] Every banner checked visually one by one (contact sheets of all
      91 plus full-size samples: milestone, 0.4.7, 0.4.8, two-line
      title 0.4.9, longest title 0.7.3, beta)
- [x] File sizes 129-165 KB per banner, about 13.4 MB in total;
      deliberately no palette compression, so gradients and text edges
      stay clean
- [ ] After the merge to `main`: check a banner raw URL in the browser
      and verify the first real release (0.4.8) with the banner in the
      notes and as an artefact
