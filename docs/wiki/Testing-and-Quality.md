# Testing and quality

## Test layout

Jest runs as a multi-project setup (`jest.config.cjs`):

- **core**: Node environment over `src/`; Supertest and nock against the Express app, mocked Discord APIs for bot services, shared services and utilities.
- **views**: Node environment over `src/client/views/` for EJS templates and client-adjacent logic.

`jest.setup.ts` enables jest-extended. JUnit results go to `reports/junit/`, coverage to `coverage/`.

## Local commands

```sh
npm test
npm run test:coverage
npm run typecheck
npm run lint
npm run build
```

## CI

Every push to `main` and every pull request runs:

- Typecheck, all tests and build (with a real MySQL service for integration tests)
- CodeQL for JavaScript/TypeScript and GitHub Actions

Dependabot and the OpenSSF Scorecard add dependency and supply-chain checks. A pull request is only merged when the required checks are green and all review conversations are resolved.

## Quality expectations

- New behaviour comes with tests; no skipped or deleted tests to make CI pass.
- Strict TypeScript, no `any` leaks.
- Lint and formatting clean.
- Security findings are fixed or documented, not suppressed silently.
