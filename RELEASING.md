# Releases

NodCord nutzt [Semantic Versioning](https://semver.org/lang/de/)
(`MAJOR.MINOR.PATCH`) und GitHub Releases mit Tags `vX.Y.Z`.

## Welche Nummer steigt?

- **Patch** (`0.4.7` -> `0.4.8`): Bugfixes, Security-Fixes ohne
  Verhaltensbruch, Doku, interne Refactorings, Dependency-Patches.
- **Minor** (`0.4.7` -> `0.5.0`): neue Features, neue Endpunkte/Kommandos,
  abwärtskompatible Erweiterungen. Vor `1.0.0` dürfen Minor-Releases auch
  brechende Änderungen enthalten, sie müssen dann im Changelog und in den
  Release Notes ausdrücklich als **Breaking** markiert werden.
- **Major** (`0.4.7` -> `1.0.0`, danach `1.x` -> `2.0.0`): brechende
  API-/Verhaltensänderungen, entfernte Endpunkte, geänderte
  Konfigurationspflichten.

Die Einstufung wird im PR angegeben (siehe PR-Template) und im Changelog
unter `[Unreleased]` gesammelt.

## Ablauf

1. Version in `package.json` (und `package-lock.json` über `npm install`)
   auf die neue Nummer setzen, Changelog-Abschnitt `[Unreleased]` in
   `[X.Y.Z] - YYYY-MM-DD` umbenennen. Per PR nach `main` mergen
   (Checks und CodeQL grün).
2. Tag auf dem Merge-Commit setzen und pushen: `git tag vX.Y.Z && git push origin vX.Y.Z`.
   Der Tag muss exakt zur Version in `package.json` passen, der Workflow
   bricht sonst ab.
3. Der Release-Workflow (`.github/workflows/release.yml`) läuft automatisch:
   Abhängigkeiten installieren, Prisma-Client erzeugen, Typecheck, Tests,
   Build, `npm pack` als Artefakt (`.tgz`) erzeugen und ein GitHub Release
   mit generierten Release Notes (Kategorien aus `.github/release.yml`)
   plus Artefakt veröffentlichen.
4. Release Notes prüfen und bei Bedarf Breaking Changes ergänzen.

Es werden keine kostenpflichtigen Dienste genutzt; der Workflow läuft auf
den Standard-GitHub-Runnern.

## Branch-Schutz (Owner-Aufgabe)

Über den Connector nicht setzbar, in den Repo-Einstellungen zu aktivieren:
`main` schützen mit Pflicht-PR, erforderlichen Status-Checks
(Typecheck/Tests/Build, CodeQL), keine Force-Pushes.

## Release-Banner

Jedes Release bekommt ein Banner (PNG, 1600 × 500) mit Version und
Release-Titel im Stil von `public/branding/nodcord-banner.svg`. Die Banner
der Kette 0.1.0 bis 0.9.9 plus 1.0.0-beta.1 gehören unter
`docs/releases/banners/` (banner PNG files still to be added) (Manifest: `titles.json`), erzeugt mit
`.github/scripts/generate-release-banner.py`. Ablauf je Release:

1. Titel festlegen; weicht der tatsächliche Inhalt vom geplanten Scope ab,
   Titel in `docs/releases/banners/titles.json` korrigieren.
2. Banner erzeugen bzw. aktualisieren:
   `python3 .github/scripts/generate-release-banner.py --all` (oder einzeln mit
   `--version`/`--title` für Releases nach der Beta) und
   `npm run banner:check` ausführen.
3. Banner als erste Zeile unter der Überschrift in die Release Notes
   einbinden (Raw-URL auf `main`, Schema in
   `docs/releases/banners/README.md`) und die PNG-Datei als
   Release-Artefakt anhängen, auch bei rückwirkenden Meilensteinen ohne
   npm-Artefakt.
