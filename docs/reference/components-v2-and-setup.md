# Components V2 and server setup

## Version evidence

- `package.json` pins `discord.js` `^14.24.0`. Components V2 builders
  (`ContainerBuilder`, `SectionBuilder`, `TextDisplayBuilder`,
  `MediaGalleryBuilder`, `SeparatorBuilder`, `ThumbnailBuilder`) and
  `MessageFlags.IsComponentsV2` ship in discord.js from 14.19.0, so the
  pinned range supports them without a dependency change.
- The bot talks to Discord API v10 (`REST { version: '10' }` in the command
  handler); Components V2 is a per-message opt-in via the
  `IS_COMPONENTS_V2` flag (`1 << 15`).
- Rules that shape the helpers in `src/bot/components/v2.ts`: with the flag
  set, `content`, `embeds`, `poll` and `stickers` are rejected; a message
  holds at most 40 components in total (nested ones count), at most 10
  top-level components and at most 4000 characters across all Text Display
  components. Editing an existing message into V2 requires explicitly
  clearing `content`/`embeds` (`v2EditPayload`); the flag cannot be removed
  again. Sources: Discord component reference
  (https://docs.discord.com/developers/components/reference) and the
  discord.js display-components guide
  (https://discordjs.guide/legacy/popular-topics/display-components).

## How messages are built now

- `v2Payload(input, options)` for `reply`/`send`/`followUp` and
  `v2EditPayload(input, options)` for `editReply`/`update`/`message.edit`
  are the only sending helpers. They always set `IsComponentsV2`, embed
  action rows into the container and validate the payload against the
  Discord limits above (plus 5 buttons per row, 25 select options).
- `V2CardBuilder` replaces the former embed builder call sites: title,
  description, fields, footer, timestamp, author, colour, thumbnail
  (Section accessory) and image (Media Gallery) render as a Container.
  Card text is truncated to the 4000-character budget instead of failing.
- `/embed-builder` was renamed to `/card-builder` (modal id
  `card-builder.modal`); the prefix subcommand `say embed` is now
  `say card` with `embed` kept as an alias.
- Modals themselves are not messages: the card-builder and setup modals keep
  using `ModalBuilder`/`TextInputBuilder`; their results are sent as V2.

### Former V1 relays, converted (owner decision 2026-12-25)

The three send sites that used to relay user-authored plain text
verbatim were converted to Components V2 by owner decision on
2026-12-25, accepting the behaviour changes below. No
bot message stays on the V1 structure:

1. `/impersonate` webhook message. The text now renders inside a
   container under the impersonated name/avatar instead of looking
   like a plain message by that user. A channel webhook is not
   application-owned, so Discord only honours its components with the
   `with_components` opt-in (`withComponents: true` in discord.js) and
   only for non-interactive components; the container/text display
   used here is non-interactive. Mentions stay disabled
   (`allowedMentions: { parse: [] }`), as before.
2. Prefix `say <text>` channel relay. The text renders inside a
   container; links no longer unfurl and copy/search behaviour of the
   relayed text changes. Mention notifications are preserved
   explicitly (`allowedMentions` parses users, roles and everyone, as
   the plain relay did; the command requires Manage Messages). The
   styled variant remains `say card` (V2).
3. Prefix `say dm` direct-message relay, converted the same way;
   mentions are disabled in the DM relay.

Relay text longer than the Components V2 budget is truncated to 4000
characters by the send helpers instead of failing at Discord's former
2000-character plain-content limit.

Every other bot message (the original 250 transformed call sites, the
92 commands from planned-commands batches 1 and 2, the dangerous/administrative
commands and shared admin safety layer from the dangerous-commands work, plus the new setup
surfaces) goes through the V2 helpers. Dashboard/API code sends no Discord
messages (checked `src/client` and `src/api`: no Discord send/webhook call
sites), so there was nothing to migrate there; the dashboard Setup page
below only writes settings.

## `/setup` command and dashboard Setup page

Both pathways share one settings source
(`src/bot/settings/guildSettings.ts`: defaults, validation, permissions,
en/de texts; `src/services/guildSettings.service.ts`: Prisma storage in the
existing per-guild `Prefix` row, `metadata.setup`, prefix mirrored into the
`prefix` column, anti-link/join-role mirrored into their feature tables).
No schema migration is needed.

Settings: `locale` (`en`/`de`, prepared for more languages per the language-standard migration),
`prefix` (1-5 chars, consumed by the prefix handler with a cache whose
TTL is the database `guildPrefixCacheTtlMs` bot setting),
`welcomeEnabled` + `welcomeChannelId` (welcome card on member join),
`logChannelId` (stored; no log consumer yet), `antiLinkEnabled` (synced to
the `Antilink` table), `joinRoleId` (synced to the `JoinRole` table).

- Discord: `/setup` (Manage Server permission, also enforced at runtime)
  shows a Components V2 card with a select menu and toggle buttons; prefix
  and channel/role IDs are edited through modals. Component and modal
  interactions are routed in `interactionCreate`/`modalSubmit`.
- Dashboard: `/dashboard/setup?guildId=<id>` (existing dashboard auth,
  admin/moderator roles) renders the same settings as a form and writes
  through the same `applyGuildSettingsPatch` validation. There is no
  user-to-guild ownership mapping yet, so the guild ID is entered
  explicitly; only dashboard admins/moderators can open the page.

## Inventory and migration status

The original inventory counted V1 send/edit call sites per file before
the migration (250 transformed call sites). Since then, the 49 commands
from planned-commands batch 1, the 43 commands from planned-commands batch 2, and the
dangerous/administrative commands plus the shared admin safety layer
(`/eval`, `/deploy`, `/database`, `/api`, `/broadcast`, `/logs`,
`/reload`, `/webhook`, `/membership`, `/nuke`, `/backup`, `/logging`,
`/impersonate` interaction replies, `/bot-banner`, `/test`, and
`adminGuard.service.ts` confirmation/rate-limit/audit messages) have
also been migrated to the V2 helpers. `/broadcast` announcements and
the `/nuke` clone announcement are V2 with mentions disabled; the
`/backup` create reply and the `/qr-code` reply attach their file to a
V2 payload. The registered command list (133 commands, including
`/setup` and the renamed `/card-builder`) lives in
`docs/reference/bot-commands.md`.

There are no remaining non-V2 Discord sends: the three former
plain-text relay exceptions were converted by owner decision on
2026-12-25 (see above). `content:`/`embeds:` hits that remain in bot
code are the V2 edit payload clearing those fields, or plain data
fields/parameters that are not Discord sends.

Known follow-ups tracked in the language-standard and Components V2 work: full bilingual (en/de) coverage
of all command texts and moving the remaining ephemeral guild-feature
state (activity, XP, games, queues, giveaways) into the database. The
guild feature settings and the `/logging` audit channel are
database-backed, and the stored `logChannelId` setup setting has
consumers (audit entries and moderation events).
