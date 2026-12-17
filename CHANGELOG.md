# Changelog

Alle nennenswerten Änderungen an NodCord werden hier dokumentiert.

Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
die Versionierung folgt [Semantic Versioning](https://semver.org/lang/de/).
Der Release-Ablauf steht in [RELEASING.md](RELEASING.md).

## [Unreleased]

### Security

- API-Pipeline: Rate-Limiter laufen vor der CORS-Prüfung (abgelehnte Origins
  und Preflights werden gezählt), 429-Antworten tragen für erlaubte Origins
  weiterhin `Access-Control-Allow-Origin` (#110, #91).
- `/system/ready` gibt an anonyme Clients nur noch `ok`/Latenz je
  Abhängigkeit aus, keine internen Fehlertexte; `monitorLimiter` gilt auch
  für `/system/health` und `/system/ready` (#110).
- `/system/metrics` verlangt die Rolle `admin` (#110).

### Added

- Release-Automatisierung: Release-Workflow bei Tags `vX.Y.Z`, generierte
  Release Notes, PR-Template, dieses Changelog (#124).

## [0.4.7] - Basislinie

- Stand vor Einführung dieses Changelogs (package.json-Version 0.4.7).
  Frühere Änderungen sind über die Git-Historie und die Issues/PRs
  nachvollziehbar.
