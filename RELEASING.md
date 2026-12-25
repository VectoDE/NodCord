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

## Branch-Schutz

Für `main` ist ein aktives Ruleset eingerichtet (Stand 25.12.2026 über die
GitHub-API geprüft): Änderungen nur per Pull Request, erforderliche
Status-Checks `Typecheck, Tests, Build`, `Analyze (javascript-typescript)`
und `Analyze (actions)` auf aktuellem Stand, CodeQL-Schwelle
`high_or_higher`, keine Löschung und keine Force-Pushes, offene
Review-Gespräche müssen aufgelöst sein. Erforderliche Freigaben: 0.
Einstellungen wie Secret Scanning, Push Protection und das automatische
Löschen gemergter Branches sind über die öffentliche API nicht einsehbar
und werden in den Repository-Einstellungen geprüft.
