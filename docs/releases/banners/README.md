# Release-Banner

Jedes Release bekommt ein Banner mit Version und Release-Titel, im Stil des
NodCord-Banners aus `public/branding/nodcord-banner.svg`:

- Format: PNG, 1600 × 500 px (wie das Branding-Banner), RGB
- Hintergrund: dunkles Blaugrau (`#0B0F14` → `#141B24`) mit feinem Raster,
  Cyan-Glow oben rechts, Orange-Glow unten links
- Akzente: Cyan `#35C5E3` und Orange `#F5A623`, zweifarbiges „N“-Zeichen
  (Cyan über, Orange unter einer Diagonalen), Knoten-Netz rechts
- Typografie: fette Sans für die Version, normale Sans für den Titel.
  Version und Titel werden vom Skript gesetzt und vermessen, nie als Teil
  eines generierten Bildes erzeugt. Passt ein Titel nicht in maximal zwei
  Zeilen, bricht das Skript mit einem Fehler ab, statt Text abzuschneiden.

## Bestand

`titles.json` ist das Manifest der Kette 0.1.0 bis 0.9.9 plus
1.0.0-beta.1 (91 Einträge mit Version, Titel und Art). Für jede Version
gehört hierher das fertige Banner `v<version>.png`; das Einspielen der
91 PNG-Dateien ist in #196 offen, bis dahin erzeugt `banner:release` sie lokal.

- Alle Titel in `titles.json` und auf den Bannern sind englisch
  (Generator-Pille `MILESTONE` / `RELEASE` / `PRE-RELEASE`).
- 0.1.0–0.4.6 tragen bewusst den generischen Titel „Retroactive
  milestone“ und die Art `milestone`: Das sind nachträglich gesetzte
  Meilenstein-Tags auf zusammenhängende Abschnitte der echten
  Git-Historie vor dem vorhandenen Release. Auf dem Banner wird deshalb
  keine konkrete Änderung behauptet.
- 0.4.7 ist das vorhandene Release („Baseline before the changelog“).
- 0.4.8–0.9.9 sind ebenfalls rückwirkend zusammenhängenden Abschnitten
  echter Commits nach v0.4.7 zugeordnet; ihre englischen Titel sind aus
  dem jeweiligen Leit-Commit abgeleitet, kein geplanter Zukunfts-Scope.
  Ändert sich eine Zuordnung, wird der Titel in `titles.json` korrigiert
  und das Banner neu erzeugt.
- 1.0.0-beta.1 ist als `prerelease` markiert (orangefarbene
  „PRE-RELEASE“-Pille statt „RELEASE“).

## Erzeugen

Voraussetzungen: Python 3.10 oder neuer, Pillow
(`python3 -m pip install pillow`) und eine fette Sans-Schrift (Noto Sans,
DejaVu Sans, Liberation Sans oder Roboto; das Skript sucht die üblichen
Pfade und akzeptiert `NODCORD_BANNER_FONT_BOLD` /
`NODCORD_BANNER_FONT_REGULAR` als Override).

```bash
# Alle 91 Banner aus dem Manifest neu erzeugen
python3 scripts/generate-release-banner.py --all

# Ein einzelnes (künftiges) Release; Version sonst aus package.json
python3 scripts/generate-release-banner.py --title "Security fixes"
python3 scripts/generate-release-banner.py --version 1.0.0 \
  --title "First stable release"

# QA: Manifest-Kette, Maße, Dateigrößen und Textpassung prüfen
python3 scripts/generate-release-banner.py --check
```

Für künftige Releases nach 1.0.0-beta.1 gilt derselbe Ablauf: Banner im
Release-PR erzeugen, unter `docs/releases/banners/v<version>.png`
einchecken, in den Release Notes einbinden und als Artefakt anhängen.
Neue Versionen werden nicht ins Manifest der 0.1.0–0.9.9-Kette
aufgenommen; `--check` prüft genau diese Kette.

## In Release Notes einbinden

Das Banner steht als erste Zeile unter der Überschrift der Release Notes.
Weil die Datei auf `main` liegt, funktioniert die Raw-URL auch für
rückwirkende Releases, deren Tag auf einem alten Commit zeigt:

```markdown
![NodCord v0.4.8 – Bump baseline-browser-mapping from 2.8.20 to 2.11.38](https://raw.githubusercontent.com/VectoDE/NodCord/main/docs/releases/banners/v0.4.8.png)
```

Zusätzlich wird die PNG-Datei als Release-Artefakt angehängt, z. B.:

```bash
gh release create v0.4.8 artifacts/*.tgz \
  docs/releases/banners/v0.4.8.png \
  --title v0.4.8 --notes-file docs/releases/v0.4.8.md --verify-tag
```

Für rückwirkende Meilensteine entfällt das npm-Artefakt, das Banner wird
trotzdem angehängt:

```bash
gh release create v0.1.0 docs/releases/banners/v0.1.0.png \
  --target <SHA> --title v0.1.0 \
  --notes-file releases/notes/v0.1.0.md
```

Damit künftige Releases das Banner automatisch bekommen, gehört in den
Release-Workflow (`.github/workflows/release.yml`) beim Veröffentlichen
die Banner-Datei des Tags als weiteres Artefakt und die Notes-Datei statt
nur generierter Notes, sinngemäß:

```yaml
- name: GitHub Release veröffentlichen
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

- [x] 91 Banner erzeugt (0.1.0–0.9.9 und 1.0.0-beta.1), keine Duplikate
- [x] Automatische Prüfung (`--check`): Manifest entspricht exakt der
      Kette, alle Dateien 1600 × 500 px RGB, Version und Titel passen in die
      Textfläche (Schriftgröße wird bei Bedarf verkleinert, Abbruch statt
      Abschneiden)
- [x] Jedes Banner einzeln visuell geprüft (Kontaktbögen aller 91 plus
      Vollbild-Stichproben: Meilenstein, 0.4.7, 0.4.8, zweizeiliger Titel
      0.4.9, längster Titel 0.7.3, Beta)
- [x] Dateigrößen 129–165 KB je Banner, zusammen rund 13,4 MB; bewusst
      keine Paletten-Kompression, damit Farbverläufe und Textkanten sauber
      bleiben
- [ ] Nach dem Merge auf `main`: Raw-URL eines Banners im Browser prüfen
      und das erste echte Release (0.4.8) mit Banner in Notes und als
      Artefakt verifizieren
