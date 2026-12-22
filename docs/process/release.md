## Release Process

Der verbindliche Ablauf steht in [RELEASING.md](../../RELEASING.md).
Dieses Dokument beschreibt nur die technischen Vorbereitungen und
Nacharbeiten, die darüber hinausgehen.

### Steps

1. **Update the version**
   - Bump the version inside `package.json` (and `package-lock.json` via `npm install`).
   - Move the `[Unreleased]` entries in `CHANGELOG.md` to the new version section.

2. **Verify Prisma**
   - Ensure all migrations are committed (`prisma/migrations`).
   - Run `npm run prisma:migrate` against a fresh MySQL instance.
   - Regenerate the Prisma Client (`npm run prisma:generate`).

3. **Tests & builds**
   - `npm run typecheck`
   - `npm test`
   - `npm run build`
   - Optionally run smoke tests against a staging environment.

4. **Code freeze**
   - Block new features; only critical fixes are allowed.
   - Review open pull requests and issues.

5. **Create the release**
   - Follow [RELEASING.md](../../RELEASING.md). The release workflow
     (`.github/workflows/release.yml`) runs on the `vX.Y.Z` tag, checks that
     the tag matches `package.json`, runs typecheck/tests/build, creates the
     npm package and publishes the GitHub Release with generated notes.

6. **Publish**
   - Run Prisma migrations in production.
   - Enable monitoring and alerts.

7. **Follow-up**
   - Highlight the release on the roadmap.
   - Gather feedback from the community.
