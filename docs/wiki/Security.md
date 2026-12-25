# Security

## Reporting a vulnerability

Please report security issues privately, not as a public issue. The process is described in [SECURITY.md](https://github.com/VectoDE/NodCord/blob/main/SECURITY.md). Include reproduction steps and affected versions; you get an acknowledgement as soon as possible.

## Supported versions

The project is pre-1.0. Security fixes land on `main`; use the latest release.

## Hardening already in place

- Startup refuses weak or missing `SESSION_SECRET` in production.
- CSRF protection with strict origin checking for cookie sessions
  (double-submit cookie with HMAC). The middleware handlers are plain
  Express functions that read the `csrf_token`/`__Host-csrf_token` cookie
  and the `x-csrf-token` header by their literal names, so CodeQL's
  `js/missing-token-validation` query can recognise the check (#169).
  A models-as-data model pack is not an alternative here: GitHub code
  scanning model packs do not support JavaScript/TypeScript analysis,
  and switching to a recognised CSRF library would drop the HMAC,
  origin/referer and fail-closed behaviour for no security gain.
- Content Security Policy without `'unsafe-inline'`: `<style>` elements
  are nonce-only and `style-src-attr 'none'` forbids style attributes
  (#174).
- Client IP from the trusted proxy chain (`TRUST_PROXY_HOPS`), not from arbitrary headers.
- Role checks from the database, not from JWT claims.
- Error responses without stack traces or internal messages.
- API key and file resources locked down, tenant and owner scoping in CRUD policies.
- Rate limiting on API and authentication routes.
- CodeQL, Snyk and OpenSSF Scorecard run in CI; GitHub Actions are pinned by commit SHA.
- Releases are built and published by a tag-triggered workflow that first runs typecheck, tests and build; the npm tarball is attached to the GitHub release.

## For operators

Keep dependencies updated, run behind a reverse proxy with TLS, restrict database access and rotate secrets. The translation feature has its own privacy guidance: [Translation-and-Privacy](Translation-and-Privacy).
