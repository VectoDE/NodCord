# Components V2 and server setup (#172)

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

### Deliberate V1 exceptions (3 send sites)

These relay user-authored plain text verbatim, where a container would
change the meaning of the message. They are a deliberate, documented
exception, not unfinished migration work; issue #172 keeps them as an
open task until the owner decides otherwise:

1. `/impersonate` webhook message (`webhook.send({ content })`). The
   point of the command is a message that looks like the impersonated
   user wrote it. A Components V2 container renders as a bot card, and a
   channel webhook that is not application-owned may only send
   non-interactive components and needs the `with_components` opt-in
   (Discord webhook reference), so the relay stays plain text.
2. Prefix `say <text>` channel relay (`channel.send({ content })`).
   Plain content preserves mention notifications, link unfurling and
   copy/search behaviour of the relayed text; a Text Display container
   changes all three. The styled variant exists as `say card` (V2).
3. Prefix `say dm` direct-message relay (`user.send({ content })`),
   for the same reasons as `say <text>`.

Every other bot message (250 transformed call sites plus the new setup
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

Settings: `locale` (`en`/`de`, prepared for more languages per #171),
`prefix` (1-5 chars, consumed by the prefix handler with a 60s cache),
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

## Inventory (before: V1, after: V2)

Counts are send/edit call sites in the file before the migration
(`embeds:` = embed payloads, `content:` = plain-text payloads).
100 of 132 command files are planned placeholders that export nothing and
are never registered; they contain no message code and are listed for
completeness.

| File (`src/bot/...`)                              | Command           | Send sites | embeds: | content: | Modal | Status                          |
| ------------------------------------------------- | ----------------- | ---------: | ------: | -------: | ----- | ------------------------------- |
| bot.ts                                            | -                 |          5 |       2 |        2 |       | V2                              |
| commands/Community/achievements.community.ts      | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/activity.community.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/afk.community.ts               | afk               |         11 |      11 |        0 |       | V2                              |
| commands/Community/aiChat.community.ts            | ai                |          3 |       1 |        2 |       | V2                              |
| commands/Community/ascii.community.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/autoTranslate.community.ts     | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/avatar.community.ts            | avatar            |          1 |       1 |        0 |       | V2                              |
| commands/Community/badges.community.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/birthday.community.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/challenge.community.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/compliment.community.ts        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/counting.community.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/emoji.community.ts             | emoji             |          2 |       1 |        1 |       | V2                              |
| commands/Community/feedback.community.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/giveaway.community.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/impersonate.community.ts       | impersonate       |          5 |       0 |        5 |       | V2                              |
| commands/Community/levels.community.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/marry.community.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/music.community.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/poll.community.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/profile.community.ts           | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/quiz.community.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/quoteWall.community.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/reputation.community.ts        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/roast.community.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/story.community.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/streak.community.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/suggest.community.ts           | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/topic.community.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Community/translateConsent.community.ts  | translate-consent |          3 |       0 |        3 |       | V2                              |
| commands/Community/translator.community.ts        | translate         |         11 |       1 |        8 |       | V2                              |
| commands/Developer/api.developer.ts               | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/bot.developer.ts               | bot-banner        |          6 |       0 |        6 |       | V2                              |
| commands/Developer/broadcast.developer.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/database.developer.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/deploy.developer.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/eval.developer.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/logs.developer.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/membership.developer.ts        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/permissions.developer.ts       | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/reload.developer.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/shard.developer.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/status.developer.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/system.developer.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/test.developer.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/uptime.developer.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Developer/webhook.developer.ts           | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/connect4.game.ts                    | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/fight.game.ts                       | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/guessNumber.game.ts                 | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/hangman.game.ts                     | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/memeWar.game.ts                     | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/race.game.ts                        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/rps.game.ts                         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/ship.game.ts                        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/tictactoe.game.ts                   | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/trivia.game.ts                      | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/truthordare.game.ts                 | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/wordChain.game.ts                   | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Game/wouldyourather.game.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/bug.general.ts                   | bug               |          9 |       3 |        6 |       | V2                              |
| commands/General/calculate.general.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/channelinfo.general.ts           | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/color.general.ts                 | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/convert.general.ts               | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/define.general.ts                | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/generator.general.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/help.general.ts                  | help              |          1 |       1 |        0 |       | V2                              |
| commands/General/invite.general.ts                | checkinvites      |          3 |       1 |        2 |       | V2                              |
| commands/General/latest.general.ts                | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/membercount.general.ts           | membercount       |          3 |       1 |        2 |       | V2                              |
| commands/General/ping.general.ts                  | ping              |          2 |       1 |        1 |       | V2                              |
| commands/General/qrCode.general.ts                | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/quote.general.ts                 | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/reminder.general.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/report.general.ts                | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/roleinfo.general.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/serverinfo.general.ts            | serverinfo        |          2 |       1 |        1 |       | V2                              |
| commands/General/shortLink.general.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/snipe.general.ts                 | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/stats.general.ts                 | stats             |          2 |       1 |        1 |       | V2                              |
| commands/General/time.general.ts                  | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/General/userinfo.general.ts              | userinfo          |          3 |       1 |        2 |       | V2                              |
| commands/General/weather.general.ts               | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/antiAlt.moderation.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/antiAttachment.moderation.ts  | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/antiCaps.moderation.ts        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/antiInvite.moderation.ts      | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/antiLink.moderation.ts        | anti-link         |         11 |       2 |        7 |       | V2                              |
| commands/Moderation/antiMassMention.moderation.ts | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/antiSpam.moderation.ts        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/antiToken.moderation.ts       | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/appeal.moderation.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/audit.moderation.ts           | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/autoMod.moderation.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/autoResponder.moderation.ts   | autoresponder     |         11 |       2 |        8 |       | V2                              |
| commands/Moderation/backup.moderation.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/ban.moderation.ts             | ban               |          8 |       2 |        6 |       | V2                              |
| commands/Moderation/banWord.moderation.ts         | ban-word          |          9 |       1 |        7 |       | V2                              |
| commands/Moderation/case.moderation.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/channel.moderation.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/deafen.moderation.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/emoji.moderation.ts           | addemoji          |          6 |       1 |        5 |       | V2                              |
| commands/Moderation/history.moderation.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/joinRole.moderation.ts        | joinrole          |          5 |       1 |        4 |       | V2                              |
| commands/Moderation/kick.moderation.ts            | kick              |          8 |       2 |        6 |       | V2                              |
| commands/Moderation/lock.moderation.ts            | lock              |          6 |       1 |        4 |       | V2                              |
| commands/Moderation/logging.moderation.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/modAi.moderation.ts           | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/mute.moderation.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/nickname.moderation.ts        | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/note.moderation.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/nuke.moderation.ts            | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/permission.moderation.ts      | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/purge.moderation.ts           | purge             |          5 |       1 |        4 |       | V2                              |
| commands/Moderation/raidProtect.moderation.ts     | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/reactionRole.moderation.ts    | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/role.moderation.ts            | role-give         |         10 |       1 |        9 |       | V2                              |
| commands/Moderation/slowmode.moderation.ts        | slowmode-enable   |          5 |       1 |        4 |       | V2                              |
| commands/Moderation/sticker.moderation.ts         | steal-sticker     |         11 |       0 |       11 |       | V2                              |
| commands/Moderation/suspicious.moderation.ts      | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/ticket.moderation.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/timeout.moderation.ts         | timeout           |          8 |       2 |        6 |       | V2                              |
| commands/Moderation/verify.moderation.ts          | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Moderation/warn.moderation.ts            | warn              |          4 |       2 |        2 |       | V2                              |
| commands/Moderation/welcome.moderation.ts         | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Other/buttonBuilder.other.ts             | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Other/buttons.other.ts                   | buttons           |          1 |       1 |        0 |       | V2                              |
| commands/Other/embedBuilder.other.ts              | embed-builder     |          1 |       0 |        1 | Modal | V2                              |
| commands/Other/embeds.other.ts                    | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Other/modalBuilder.other.ts              | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| commands/Other/modals.other.ts                    | -                 |          0 |       0 |        0 |       | Platzhalter (nicht registriert) |
| events/afk.event.ts                               | -                 |          2 |       2 |        0 |       | V2                              |
| events/botping.event.ts                           | -                 |          1 |       1 |        0 |       | V2                              |
| events/interactionCreate.event.ts                 | -                 |          3 |       0 |        3 |       | V2                              |
| events/modalSubmit.event.ts                       | -                 |          2 |       1 |        1 |       | V2                              |
| prefix/ban.prefix.ts                              | -                 |         12 |       3 |        0 |       | V2                              |
| prefix/clear.prefix.ts                            | -                 |         13 |       1 |        0 |       | V2                              |
| prefix/help.prefix.ts                             | -                 |          7 |       5 |        0 |       | V2                              |
| prefix/kick.prefix.ts                             | -                 |          9 |       2 |        0 |       | V2                              |
| prefix/mute.prefix.ts                             | -                 |         14 |       4 |        0 |       | V2                              |
| prefix/ping.prefix.ts                             | -                 |          4 |       2 |        1 |       | V2                              |
| prefix/say.prefix.ts                              | -                 |         12 |       1 |        0 |       | V2                              |
| commands/General/setup.general.ts                 | setup             |        new |       0 |        0 | Modal | V2                              |
