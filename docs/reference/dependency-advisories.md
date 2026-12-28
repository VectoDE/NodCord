# Dependency advisories: fixed and accepted findings

This page records how NodCord handles published advisories for its npm
dependencies. It complements the `overrides` in `package.json`: every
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
| pm2          | js-yaml advisories and GHSA-x5gf-qvw8-r2rm via older pm2            | `pm2 ^7.1.2` declared (lockfile resolves 7.1.4, nested `js-yaml` 4.3.2)                                                                  |
| mysql2       | GHSA-f763-mv98-7rv9 (SQL injection under `NO_BACKSLASH_ESCAPES`)    | `mysql2 ^3.25.0`, lockfile 3.27.0; `overrides.prisma.mysql2: ^3.27.0` keeps any copy under Prisma on the same version                    |

MongoDB, Mongoose and connect-mongo were unused in the code base and are no
longer dependencies, which also clears their advisories. The same applies to
`puppeteer`, `sharp` and `discord-player`: nothing imports them, and removing
`discord-player` also removes the `file-type` and `css-what` findings below.
`googleapis` and `quickchart-js` were likewise unused (no import anywhere in
the code base) and are removed as well, together with their transitive
`node-fetch`, `whatwg-url`, `tr46` and `punycode` chains.

Scanner findings that name older transitive versions of `ws`,
`follow-redirects` or `uuid` do not match the installed tree: the lockfile
resolves `ws` 8.23.1 (pinned by `overrides.ws`), `follow-redirects` 1.16.3
(pinned by `overrides.follow-redirects`, above the fixed 1.15.6) and `uuid`
13.0.2 for the direct dependency (above the fixed 11.1.1; the only other copy
is the development-only `jest-junit` one at 11.1.1), and `pm2` 7.1.4 no
longer depends on `uuid` at all. A scanner that resolves `package.json`
ranges without the lockfile or the overrides will keep reporting those
findings until it re-tests the lockfile tree.

## Accepted

These findings stay open on purpose. Re-check them whenever the upstream
package releases a new version.

- Command injection via `@discordjs/voice`, `prism-media` and
  `ffmpeg-static`: not present in the installed tree. None of the three
  packages appears in `package-lock.json`, `discord.js` declares no peer
  dependency on `@discordjs/voice` in the resolved version, and nothing in
  the code base imports voice, `prism-media` or `ffmpeg`. The finding is
  therefore not reachable; it can only be cleared in the scanner itself
  (re-test of the lockfile tree or an explicit ignore with this reason),
  not by a dependency change. Re-check immediately if voice features are
  ever added, because then the chain becomes real.
