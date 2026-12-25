# Changelog

Alle nennenswerten Änderungen an NodCord werden hier dokumentiert.

Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
die Versionierung folgt [Semantic Versioning](https://semver.org/lang/de/).
Der Release-Ablauf steht in [RELEASING.md](RELEASING.md).

## [Unreleased]

### Changed

- Repository-Konfiguration vervollständigt: CODEOWNERS, SUPPORT.md,
  Issue-Templates mit Labels und Kontaktlinks (Security/Discussions),
  Dependabot-Labels und Commit-Präfixe, Release-Notes-Kategorien nur mit
  existierenden Labels, Lizenzangaben auf BSD-3-Clause vereinheitlicht
  (wie in `LICENSE`), tote Test-Skripte `test:api`/`test:bot` durch
  `test:core` ersetzt, Prisma-Migrationen werden nicht mehr per
  `.gitignore` ausgeschlossen.

### Security

- Rollen kommen ausschliesslich aus der Datenbank, nicht mehr aus JWT-Claims;
  Rollenentzug wirkt sofort, Token-Refresh laedt die Rolle frisch und lehnt
  geloeschte Nutzer ab (#108).
- Mitglieder lesen Projekte/Organisationen/Gruppen/Chats ueber die
  Member-Tabellen statt Json-Felder; Json-Mitglieder sind ueber die API nicht
  mehr setzbar (#107).
- Kommentare nur auf veroeffentlichte Blogs im eigenen Tenant, Antworten nur
  auf freigegebene Kommentare (#107).
- Unbekannte Body-Felder ergeben 400 statt still verworfen zu werden (#107).
- Developer-Program-Bewerbung fuer Nicht-Mitglieder geoeffnet (eine Bewerbung
  je Nutzer, Freischaltung nur Admins) (#107).
- Feedback/Tickets bekommen Besitzerbezug ueber `ownerUserId`/`User.discordId`
  (Schema-Aenderung vor Deploy auf die Datenbank anwenden) (#107).
- Produkte und freigegebene Kommentare bleiben fail-closed nicht oeffentlich
  (#107).
- API-Pipeline: Rate-Limiter laufen vor der CORS-Prüfung (abgelehnte Origins
  und Preflights werden gezählt), 429-Antworten tragen für erlaubte Origins
  weiterhin `Access-Control-Allow-Origin` (#110, #91).
- `/system/ready` gibt an anonyme Clients nur noch `ok`/Latenz je
  Abhängigkeit aus, keine internen Fehlertexte; `monitorLimiter` gilt auch
  für `/system/health` und `/system/ready` (#110).
- `/system/metrics` verlangt die Rolle `admin` (#110).

### Added

- Generische API-Listen: `filter[field]=value` (mehrfach = IN),
  `sort`/`order` und `search`/`q` fuer alle 27 CRUD-Ressourcen, nur
  ueber Allowlisten (`crudListFields`), unbekannte Felder/Werte
  ergeben 400, der Scope kann nie erweitert werden (#39).
- Migration `20261225_translation_consent` fuer die
  Einwilligungstabelle von `/translate`; Legacy-Sprachcode-Fallback
  (`zh-Hans` -> `zh` usw.) fuer aeltere LibreTranslate-Server (#132).
- Release-Automatisierung: Release-Workflow bei Tags `vX.Y.Z`
  (Version-Prüfung gegen `package.json`, Typecheck/Tests/Build, npm-Paket als
  Release-Artefakt), generierte Release Notes, PR-Template, Releases-Doku,
  dieses Changelog (#124).

### Changed

- Version auf 1.0.0-beta.1 gesetzt (package.json, package-lock,
  OpenAPI, Roadmap); Tag/Release `v1.0.0-beta.1` folgt nach Absprache
  des Inhabers (#138).
- Kontaktformular validiert Eingaben (Pflichtfelder, E-Mail-Format,
  keine Zeilenumbrueche im Betreff) und setzt `Reply-To` (#117).
- Prisma ORM 6 auf 7 migriert: `@prisma/client`/`prisma` 7.10.1,
  MariaDB-Driver-Adapter für MySQL, `prisma.config.ts` statt
  Datasource-URL im Schema, Generator `prisma-client` mit Ausgabe nach
  `src/generated/prisma` (#57). Node-Mindestversion steigt auf 20.19.0.

### Removed

- Ungenutzte Abhaengigkeit `@azure/msal-node` samt uuid-Override
  entfernt; MSAL wird im Code nirgends verwendet (#117).

## [0.4.7] - Basislinie

- Stand vor Einführung dieses Changelogs (package.json-Version 0.4.7).
  Frühere Änderungen sind über die Git-Historie und die Issues/PRs
  nachvollziehbar.
