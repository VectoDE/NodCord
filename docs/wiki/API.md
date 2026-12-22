# API

The REST API is an Express application mounted under `/api/v1` plus system routes under `/system`.

## Authentication

- **API key** (`x-api-key`) for machine clients, used by bot and integrations.
- **Bearer JWT** or **cookie session** for user requests. Cookie-based requests additionally need a CSRF token from `/api/v1/csrf-token`.
- Role and permission checks are enforced per route and resource policy, including tenant and owner scoping.

## Access control

CRUD resources share one policy layer (`src/api/shared/crud.policy.ts`): who may read or write, which fields are writable, which are never returned, and how records are scoped to a tenant or owner. See [`docs/reference/api-access-control.md`](https://github.com/VectoDE/NodCord/blob/main/docs/reference/api-access-control.md).

## Rate limiting

Rate limits are applied per router and globally, with a configurable store. See [`docs/reference/rate-limiting.md`](https://github.com/VectoDE/NodCord/blob/main/docs/reference/rate-limiting.md).

## System routes

- `GET /system/health`: liveness.
- `GET /system/ready`: readiness including dependency checks (no internal details for anonymous clients).
- `GET /system/metrics`: runtime metrics, admin bearer token only.

## Specification

The OpenAPI document is [`docs/openapi.yml`](https://github.com/VectoDE/NodCord/blob/main/docs/openapi.yml). A test checks that every mounted route is documented.

## Errors

Errors use one response shape and never include stack traces or internal messages. Rate-limited requests answer `429`, forbidden ones `403`, unauthenticated ones `401`.
