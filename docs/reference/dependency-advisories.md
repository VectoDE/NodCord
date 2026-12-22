# Dependency advisories: fixed and accepted findings

This page records how NodCord handles published advisories for its npm
dependencies (#139). It complements the `overrides` in `package.json`: every
entry below is either fixed by an override/update or consciously accepted with
a reason.

Measure with:

```bash
npm audit
osv-scanner -L package-lock.json
```

## Fixed

| Package      | Advisory                                                            | Fix                                                                                                                                      |
| ------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| esbuild      | GHSA-g7r4-m6w7-qqqr (arbitrary file read in the Windows dev server) | `overrides.tsup.esbuild: ^0.28.2`; only `esbuild.transform` is used (`scripts/build.mjs`), never `serve`                                 |
| ws           | GHSA-37g9-w4hg-h9qr (pong-flood memory exhaustion)                  | `overrides.ws: 8.23.1`                                                                                                                   |
| semver       | GHSA-rfgr-cjwv-66j6 (ReDoS)                                         | `overrides.semver: 7.8.6`                                                                                                                |
| glob         | GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g       | `overrides.glob: 14.0.6` (with `minimatch: 11.0.10`)                                                                                     |
| minimatch    | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4, GHSA-3924-r96c-gp9w       | `overrides` for `readdir-glob`, `nodemon`, `test-exclude`, `eslint-plugin-sonarjs` and `@typescript-eslint/typescript-estree` to 11.0.10 |
| deepmerge-ts | GHSA-ggr8-5vv4-36mx (stack exhaustion)                              | `overrides.@prisma/config.deepmerge-ts: ^8.0.3`                                                                                          |
| effect       | GHSA-7589-6fvf-x4pw (ReDoS)                                         | `overrides.@prisma/config.effect: ^3.22.6`                                                                                               |
| mysql2       | GHSA-f763-mv98-7rv9 (SQL injection under `NO_BACKSLASH_ESCAPES`)    | `mysql2 ^3.25.0`, lockfile 3.27.0                                                                                                        |

MongoDB, Mongoose and connect-mongo were unused in the code base and are no
longer dependencies, which also clears their advisories.

## Accepted

These findings stay open on purpose. Re-check them whenever the upstream
package releases a new version.

| Package (parent)                                    | Advisory                                                      | Why accepted                                                                                                                                                                                                                                          |
| --------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| file-type 16.5.4 (`@discord-player/extractor`)      | GHSA-5v7r-6r5c-r473 (infinite loop in the ASF parser)         | The extractor pins `file-type ^16.5.4`; the fix landed in 21.3.1, which is ESM-only with a different API. Overriding it would break track resolution. The parser only sees media the bot resolves, and malformed input can at most hang that request. |
| css-what 6.2.2 (`node-html-parser` -> `css-select`) | GHSA-2xp8-p559-r942, GHSA-4x64-245j-54h4, GHSA-9j36-46c5-8qff | Fixed in 8.1.0, which is ESM-only; `css-select` 5 is CommonJS. The selectors come from the extractor's source, not from remote HTML, so an attacker cannot supply a deeply nested selector.                                                           |
