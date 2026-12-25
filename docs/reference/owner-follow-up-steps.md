# Follow-up to the Discord owner-link schema change: owner steps for the access-control and tenant-scope work

Marked follow-up for the remaining unchecked owner tasks after
the Discord owner-link schema change merged. These steps need the owner, a browser session, or a production
database and must not be ticked off before they really happened.

## 1. Apply the schema change before deploying the Discord owner-link code

`prisma/migrations/20261217_discord_owner_link/migration.sql` in this PR
contains the additive SQL for `user.discordId`, `feedback.ownerUserId` and
`ticket.ownerUserId`, including a backfill from existing Discord ids.
Alternatively run `npm run prisma:push` against the target database.
Until this is applied, feedback/ticket/user queries from the new Prisma
client will fail on the missing columns.

After applying: link Discord ids for existing users
(`user.discordId`), then tick the Discord checkbox in the tracker.

## 2. Run the database integration test in CI

The test exists (`src/api/shared/__tests__/crud.integration.test.ts`,
env-gated by `DATABASE_URL_TEST`). The workflow change (MySQL service,
`DATABASE_URL_TEST`, `prisma db push` step) is documented in
`docs/reference/api-access-control.md`; workflow files cannot be written
through the current GitHub App integration (no `workflows` permission).
After the first green CI run with the service, tick the integration-test
checkbox in the tracker.

## 3. Drop the legacy Json member columns

Member reads now use `ProjectMember`, `OrganizationMember`, `GroupMember`
and `ChatParticipant`; the Json fields are no longer writable through the
API. Dropping `project.members`, `organization.members`, `group.members`
and `chat.participants` is a separate, destructive database migration:
first backfill the member tables from the Json values, verify counts, then
drop the columns in a maintenance window. Only then tick the member-table
checkbox in the tracker.
