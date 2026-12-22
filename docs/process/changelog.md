# CHANGELOG

> Historischer Stand. Das aktuelle Changelog steht in
> [CHANGELOG.md](../../CHANGELOG.md) (Keep a Changelog) und wird mit jedem
> Release gepflegt.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

## [2.0.0-alpha] - 2025-10-22

### Added

- Prisma schema (`prisma/schema.prisma`) with core models for users, roles, projects, and tickets.
- Updated documentation (README, installation guide, architecture overview, contributing).
- New project guides for TypeScript/Prisma inside `docs/planning` and `docs/process`.
- Nodemon/TypeScript configuration for `npm run dev` and new npm scripts (Prisma, build, formatting).

### Removed

- Legacy `build.js` script and outdated build notes.

## [1.0.1] - 2024-08-01

### Changed

- Updated documentation

## [1.0.0] - 2024-07-28

### Added

- Initial version of NodCord
- Core API endpoints
- Discord bot with `!ping` and `!info` commands
