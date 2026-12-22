# Dependency advisories: fixed and accepted findings

This page records how NodCord handles published advisories for its npm
dependencies (#139). It complements `package.json` `overrides`: every entry
below is either fixed by an override/update or consciously accepted with a
reason.

Measure with:

```bash
npm audit
osv-scanner -L package-lock.json
```

## Fixed

| Package      | Advisory                                                            | Fix                                                                                                      |
| ------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| esbuild      | GHSA-g7r4-m6w7-qqqr (arbitrary file read in the Windows dev server) | `overrides.tsup.esbuild: ^0.28.2`; only `esbuild.transform` is used (`scripts/build.mjs`), never `serve` |
| ws           | GHSA-37g9-w4hg-h9qr (pong-flood memory exhaustion)                  | `socket.io-adapter` 2.5.9 requires `ws ^8.23.0`                                                          |
| semver       | GHSA-rfgr-cjwv-66j6 (ReDoS)                                         | targeted overrides to `^7.8.6` for the parents that pinned older 7.x                                     |
| minimatch    | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4                            | `overrides.readdir-glob.minimatch: ^11.0.20` (production path via `archiver`)                            |
| deepmerge-ts | GHSA-ggr8-5vv4-36mx (stack exhaustion)                              | `overrides.@prisma/config.deepmerge-ts: ^8.0.3`                                                          |
| effect       | GHSA-7589-6fvf-x4pw (ReDoS)                                         | `overrides.@prisma/config.effect: ^3.22.6`                                                               |
| mysql2       | GHSA-f763-mv98-7rv9 (SQL injection under `NO_BACKSLASH_ESCAPES`)    | `npm update mysql2` to 3.27.0 (fixed in 3.25.0)                                                          |

MongoDB, Mongoose and connect-mongo were unused in the code base and were
removed (#139), which also clears their advisories.

## Accepted

These findings stay open on purpose. Re-check them whenever the upstream
package releases a new version.

| Package (parent)                                              | Advisory                                                                           | Why accepted                                                                                                                                                                                                                                          |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| file-type 16.5.4 (`@discord-player/extractor`)                | GHSA-5v7r-6r5c-r473 (infinite loop in the ASF parser)                              | The extractor pins `file-type ^16.5.4`; the fix landed in 21.3.1, which is ESM-only with a different API. Overriding it would break track resolution. The parser only sees media the bot resolves, and malformed input can at most hang that request. |
| css-what 6.2.2 (`node-html-parser` -> `css-select`)           | GHSA-2xp8-p559-r942, GHSA-4x64-245j-54h4, GHSA-9j36-46c5-8qff                      | Fixed in 8.1.0, which is ESM-only; `css-select` 5 is CommonJS. The selectors come from the extractor's source, not from remote HTML, so an attacker cannot supply a deeply nested selector.                                                           |
| glob 10/13, minimatch 9/10 (dev: Jest, test-exclude, nodemon) | GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | Dev-only toolchain, never shipped. The fixes need glob 14 / minimatch 11 majors that Jest 30 does not support (see #115).                                                                                                                             |
