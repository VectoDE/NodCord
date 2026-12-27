# API Access Control for Generic CRUD Resources

The 27 generic REST resources under `/api/v1/*` are built by `createCrudController`
(`src/api/shared/crud.factory.ts`). Every controller requires a policy from the central
table in `src/api/shared/crud.policy.ts`. Without a policy the controller cannot be created.

## Rules

| Situation                                                        | Response                                                        |
| ---------------------------------------------------------------- | --------------------------------------------------------------- |
| No authenticated user (`req.user` without id)                    | `401 Unauthorized`                                              |
| Role does not permit the operation                               | `403 Forbidden`                                                 |
| Record outside the caller's scope (owner, tenant, public filter) | `404 Not Found` (existence is not revealed)                     |
| Operation disabled for the resource                              | `405 Method Not Allowed`                                        |
| Unknown body field on create/update                              | `400 Bad Request` (field names listed, access-control decision) |

- **Roles** come from the database: the auth layer loads `role` and `tenantId` fresh for every
  request (`loadAuthUser` in `src/api/app.ts`). JWT claims (`role`/`roles`/`scopes`) are never
  treated as roles, so a role change or revocation takes effect immediately without
  waiting for token expiry. Token refresh also re-reads the role from the database and rejects
  deleted users. Comparison is case-insensitive (`ADMIN` from the Prisma enum equals `admin`).
- **access `admin`**: only privileged roles (default `admin`, per resource extendable).
- **access `owner`**: non-privileged users see and change only records whose owner field
  equals their user id. The filter is part of `list`, `get`, `update` and `delete`.
  `ownerOperations` can restrict which operations an owner may run.
- **access `public-read`**: every authenticated user may read records matching `publicWhere`
  (for example published, not archived). Writes need a privileged role.
- **access `member`**: members recorded in the member table (`ProjectMember`,
  `OrganizationMember`, with `leftAt = null`) may read; writes need a privileged role.
  For `group` and `chat` (access `owner` plus `memberRelation`) members may also read, but
  only the owner writes. The legacy Json fields `members`/`participants` are no longer
  writable through the API and are not authoritative; dropping the columns is a
  separate database migration.
- **Tenant scope** (confirmed semantics): for models with `tenantId`, queries are
  limited to the caller's tenant. Users without a tenant only see records without a tenant
  (`tenantId = null`). A privileged user without a tenant is the global admin and sees all
  tenants; a privileged user with a tenant stays inside that tenant. New records get the
  caller's tenant; a `tenantId` in the body is an unknown field and rejected with `400`.
- **Output filter**: fields listed in `omit` (passwords, tokens, API key values) are excluded
  via Prisma `omit` and removed again before the response is sent.
- **Input allowlist**: `create` and `update` only take fields from `writable`
  (plus `createOnly` on create and `privilegedWritable` for privileged roles). Unknown fields
  are rejected with `400` instead of being silently dropped (access-control decision), so typos and
  mass-assignment attempts are visible. Owner, tenant and audit fields (`createdById`,
  `updatedById`) are set by the server.
- **Developer program application**: authenticated non-members may apply with
  `POST /api/v1/developer-programs` (exactly one application per user) and read their own
  status; activation (`isActive`) and deletion are admin-only.
- **Comments**: creating a comment requires a published, non-archived blog in the
  caller's tenant; replies require an approved parent comment in the same blog and tenant.
  The comment inherits the blog's tenant.
- **Feedback/tickets**: `userId` holds the Discord id; `ownerUserId` links it to the
  user via `User.discordId`. Owners may read and create their own entries (and update their
  own ticket text); status, assignment and resolution stay admin-only. Creating through the
  API requires a linked Discord account. Deploy order: apply the schema change
  (`User.discordId`, `Feedback.ownerUserId`, `Ticket.ownerUserId`) to the database before
  deploying this code.
- **Decisions (fail-closed)**: products are not publicly readable and approved comments
  are not publicly readable until the owner explicitly enables public access. Both stay
  behind authentication and their current policies.

## Matrix

| Resource         | Access      | Privileged roles | Owner field  | Tenant | Omitted fields                                            |
| ---------------- | ----------- | ---------------- | ------------ | ------ | --------------------------------------------------------- |
| apiKey           | admin       | admin            | –            | yes    | key (create disabled, keys need a dedicated issuing flow) |
| blog             | public-read | admin            | –            | yes    | – (public: published, not archived, not deleted)          |
| bug              | admin       | admin            | –            | no     | –                                                         |
| category         | public-read | admin            | –            | yes    | – (public: active)                                        |
| chat             | owner       | admin            | createdById  | yes    | – (members via ChatParticipant may read)                  |
| comment          | owner       | admin            | authorId     | yes    | – (status only for admins)                                |
| company          | admin       | admin            | –            | yes    | –                                                         |
| developerProgram | owner       | admin            | userId       | no     | – (owner: list, get, create; activation only by admins)   |
| favorite         | owner       | admin            | userId       | no     | –                                                         |
| feedback         | owner       | admin            | ownerUserId  | yes    | – (owner: list, get, create; Discord link via discordId)  |
| file             | admin       | admin            | –            | no     | – (create disabled, path is set by the upload flow)       |
| group            | owner       | admin            | createdById  | yes    | – (members via GroupMember may read)                      |
| invoice          | admin       | admin            | –            | yes    | –                                                         |
| log              | admin       | admin            | –            | yes    | – (read only)                                             |
| newsletter       | admin       | admin            | –            | yes    | –                                                         |
| order            | admin       | admin, manager   | –            | yes    | –                                                         |
| organization     | member      | admin            | –            | yes    | – (members via OrganizationMember may read)               |
| payment          | admin       | admin, finance   | –            | yes    | –                                                         |
| product          | admin       | admin            | –            | yes    | – (not public, fail-closed access-control decision)       |
| project          | member      | admin            | –            | yes    | – (members via ProjectMember may read)                    |
| role             | admin       | admin            | –            | yes    | – (isSystem is server-only)                               |
| subscriber       | admin       | admin            | –            | yes    | –                                                         |
| tag              | public-read | admin            | –            | yes    | – (public: active)                                        |
| task             | owner       | admin            | assignedToId | yes    | – (owner: list, get, update of status)                    |
| team             | owner       | admin            | ownerId      | yes    | –                                                         |
| ticket           | owner       | admin            | ownerUserId  | yes    | – (owner: list, get, create, update own text)             |
| user             | admin       | admin            | –            | yes    | password, verificationToken, accessToken, refreshToken    |

The writable fields per resource are maintained only in `crud.policy.ts`; tests in
`src/api/shared/__tests__/` check that no allowlist contains server-controlled fields.

## Adding a resource

1. Add the name to `CrudResource` and a policy to `crudPolicies` in `crud.policy.ts`.
   Start with `access: 'admin'` and widen only with a documented reason.
2. List every secret column of the model in `omit`. Names must exist in the Prisma model.
3. Register the controller in `src/api/controllers/registry.ts` with `policy: crudPolicies.<name>`.
4. Extend the tests and this matrix.

## List query parameters

`list` accepts `page` and `limit` for every resource. Filtering, sorting and searching
are opt-in per policy (fail-closed):

| Parameter                       | Policy field | Meaning                                                 |
| ------------------------------- | ------------ | ------------------------------------------------------- |
| `?<field>=<value>`              | `filterable` | Exact match on an allowlisted field                     |
| `?sort=<field>&order=asc\|desc` | `sortable`   | Ordering; unknown fields answer `400`                   |
| `?search=<term>`                | `searchable` | One `contains`-OR across the allowlisted string columns |

Defaults: no filters and no search, sorting only by `id`. The current allowlists are in
`crudPolicies` (`src/api/shared/crud.policy.ts`): for example `apiKey` on `name`, `blog`
on `title`/`publishedAt` and `user` on `email`/`username`.

## Database integration test

`src/api/shared/__tests__/crud.integration.test.ts` verifies update/delete with
`tenantId = null` in the Prisma `where` clause against a real MySQL database. It is skipped
unless `DATABASE_URL_TEST` is set.

CI (`.github/workflows/ci.yml`) starts a MySQL 8.4 service, runs
`prisma db push --skip-generate` against it and sets `DATABASE_URL_TEST`, so the test runs on
every push and pull request. Locally, start any MySQL instance, point `DATABASE_URL_TEST` at
it, push the schema (`DATABASE_URL_TEST=... npx prisma db push`) and run `npm test`.

## API key issuance configuration

`POST /api/v1/api-keys/issue` reads its limits from the database table
`system_setting` (per tenant and environment) at request time, so they can
change without a redeploy: `apiKey.defaultValidityDays` (default 90) and
`apiKey.maxNameLength` (default 100). Missing or invalid rows fall back to
the defaults. Only the pepper secret (`API_KEY_PEPPER`, fallback
`SESSION_SECRET`) stays in the environment.
