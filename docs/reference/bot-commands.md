# Discord bot commands

Status of every command file under `src/bot/commands`. The bot registers a command only when the file exports a valid `data` + `execute` module. Files marked as planned are deliberate placeholders: they export nothing, are skipped on startup and are never published to Discord.

Command names use kebab-case because Discord only allows lowercase slash-command names; planned names from issue #170 such as `/qrCode` therefore ship as `/qr-code`.

## Implemented (registered, 133)

| Command | File |
| ------- | ---- |

| `/achievements` | `src/bot/commands/Community/achievements.community.ts` |
| `/activity` | `src/bot/commands/Community/activity.community.ts` |
| `/addemoji` | `src/bot/commands/Moderation/emoji.moderation.ts` |
| `/afk` | `src/bot/commands/Community/afk.community.ts` |
| `/ai` | `src/bot/commands/Community/aiChat.community.ts` |
| `/anti-alt` | `src/bot/commands/Moderation/antiAlt.moderation.ts` |
| `/anti-attachment` | `src/bot/commands/Moderation/antiAttachment.moderation.ts` |
| `/anti-caps` | `src/bot/commands/Moderation/antiCaps.moderation.ts` |
| `/anti-invite` | `src/bot/commands/Moderation/antiInvite.moderation.ts` |
| `/anti-link` | `src/bot/commands/Moderation/antiLink.moderation.ts` |
| `/anti-mass-mention` | `src/bot/commands/Moderation/antiMassMention.moderation.ts` |
| `/anti-spam` | `src/bot/commands/Moderation/antiSpam.moderation.ts` |
| `/anti-token` | `src/bot/commands/Moderation/antiToken.moderation.ts` |
| `/api` | `src/bot/commands/Developer/api.developer.ts` |
| `/appeal` | `src/bot/commands/Moderation/appeal.moderation.ts` |
| `/ascii` | `src/bot/commands/Community/ascii.community.ts` |
| `/audit` | `src/bot/commands/Moderation/audit.moderation.ts` |
| `/auto-translate` | `src/bot/commands/Community/autoTranslate.community.ts` |
| `/automod` | `src/bot/commands/Moderation/autoMod.moderation.ts` |
| `/autoresponder` | `src/bot/commands/Moderation/autoResponder.moderation.ts` |
| `/avatar` | `src/bot/commands/Community/avatar.community.ts` |
| `/backup` | `src/bot/commands/Moderation/backup.moderation.ts` |
| `/badges` | `src/bot/commands/Community/badges.community.ts` |
| `/ban` | `src/bot/commands/Moderation/ban.moderation.ts` |
| `/ban-word` | `src/bot/commands/Moderation/banWord.moderation.ts` |
| `/birthday` | `src/bot/commands/Community/birthday.community.ts` |
| `/bot-banner` | `src/bot/commands/Developer/bot.developer.ts` |
| `/broadcast` | `src/bot/commands/Developer/broadcast.developer.ts` |
| `/bug` | `src/bot/commands/General/bug.general.ts` |
| `/button-builder` | `src/bot/commands/Other/buttonBuilder.other.ts` |
| `/buttons` | `src/bot/commands/Other/buttons.other.ts` |
| `/calculate` | `src/bot/commands/General/calculate.general.ts` |
| `/card-builder` | `src/bot/commands/Other/embedBuilder.other.ts` |
| `/case` | `src/bot/commands/Moderation/case.moderation.ts` |
| `/challenge` | `src/bot/commands/Community/challenge.community.ts` |
| `/channel` | `src/bot/commands/Moderation/channel.moderation.ts` |
| `/channelinfo` | `src/bot/commands/General/channelinfo.general.ts` |
| `/checkinvites` | `src/bot/commands/General/invite.general.ts` |
| `/color` | `src/bot/commands/General/color.general.ts` |
| `/compliment` | `src/bot/commands/Community/compliment.community.ts` |
| `/connect-4` | `src/bot/commands/Game/connect4.game.ts` |
| `/convert` | `src/bot/commands/General/convert.general.ts` |
| `/counting` | `src/bot/commands/Community/counting.community.ts` |
| `/database` | `src/bot/commands/Developer/database.developer.ts` |
| `/deafen` | `src/bot/commands/Moderation/deafen.moderation.ts` |
| `/define` | `src/bot/commands/General/define.general.ts` |
| `/deploy` | `src/bot/commands/Developer/deploy.developer.ts` |
| `/embeds` | `src/bot/commands/Other/embeds.other.ts` |
| `/emoji` | `src/bot/commands/Community/emoji.community.ts` |
| `/eval` | `src/bot/commands/Developer/eval.developer.ts` |
| `/feedback` | `src/bot/commands/Community/feedback.community.ts` |
| `/fight` | `src/bot/commands/Game/fight.game.ts` |
| `/generator` | `src/bot/commands/General/generator.general.ts` |
| `/giveaway` | `src/bot/commands/Community/giveaway.community.ts` |
| `/guess-number` | `src/bot/commands/Game/guessNumber.game.ts` |
| `/hangman` | `src/bot/commands/Game/hangman.game.ts` |
| `/help` | `src/bot/commands/General/help.general.ts` |
| `/history` | `src/bot/commands/Moderation/history.moderation.ts` |
| `/impersonate` | `src/bot/commands/Community/impersonate.community.ts` |
| `/joinrole` | `src/bot/commands/Moderation/joinRole.moderation.ts` |
| `/kick` | `src/bot/commands/Moderation/kick.moderation.ts` |
| `/latest` | `src/bot/commands/General/latest.general.ts` |
| `/levels` | `src/bot/commands/Community/levels.community.ts` |
| `/lock` | `src/bot/commands/Moderation/lock.moderation.ts` |
| `/logging` | `src/bot/commands/Moderation/logging.moderation.ts` |
| `/logs` | `src/bot/commands/Developer/logs.developer.ts` |
| `/marry` | `src/bot/commands/Community/marry.community.ts` |
| `/membercount` | `src/bot/commands/General/membercount.general.ts` |
| `/membership` | `src/bot/commands/Developer/membership.developer.ts` |
| `/meme-war` | `src/bot/commands/Game/memeWar.game.ts` |
| `/mod-ai` | `src/bot/commands/Moderation/modAi.moderation.ts` |
| `/modal-builder` | `src/bot/commands/Other/modalBuilder.other.ts` |
| `/modals` | `src/bot/commands/Other/modals.other.ts` |
| `/music` | `src/bot/commands/Community/music.community.ts` |
| `/mute` | `src/bot/commands/Moderation/mute.moderation.ts` |
| `/nickname` | `src/bot/commands/Moderation/nickname.moderation.ts` |
| `/note` | `src/bot/commands/Moderation/note.moderation.ts` |
| `/nuke` | `src/bot/commands/Moderation/nuke.moderation.ts` |
| `/permission` | `src/bot/commands/Moderation/permission.moderation.ts` |
| `/permissions` | `src/bot/commands/Developer/permissions.developer.ts` |
| `/ping` | `src/bot/commands/General/ping.general.ts` |
| `/poll` | `src/bot/commands/Community/poll.community.ts` |
| `/profile` | `src/bot/commands/Community/profile.community.ts` |
| `/purge` | `src/bot/commands/Moderation/purge.moderation.ts` |
| `/qr-code` | `src/bot/commands/General/qrCode.general.ts` |
| `/quiz` | `src/bot/commands/Community/quiz.community.ts` |
| `/quote` | `src/bot/commands/General/quote.general.ts` |
| `/quote-wall` | `src/bot/commands/Community/quoteWall.community.ts` |
| `/race` | `src/bot/commands/Game/race.game.ts` |
| `/raid-protect` | `src/bot/commands/Moderation/raidProtect.moderation.ts` |
| `/reaction-role` | `src/bot/commands/Moderation/reactionRole.moderation.ts` |
| `/reload` | `src/bot/commands/Developer/reload.developer.ts` |
| `/reminder` | `src/bot/commands/General/reminder.general.ts` |
| `/report` | `src/bot/commands/General/report.general.ts` |
| `/reputation` | `src/bot/commands/Community/reputation.community.ts` |
| `/roast` | `src/bot/commands/Community/roast.community.ts` |
| `/role-give` | `src/bot/commands/Moderation/role.moderation.ts` |
| `/roleinfo` | `src/bot/commands/General/roleinfo.general.ts` |
| `/rps` | `src/bot/commands/Game/rps.game.ts` |
| `/serverinfo` | `src/bot/commands/General/serverinfo.general.ts` |
| `/setup` | `src/bot/commands/General/setup.general.ts` |
| `/shard` | `src/bot/commands/Developer/shard.developer.ts` |
| `/ship` | `src/bot/commands/Game/ship.game.ts` |
| `/short-link` | `src/bot/commands/General/shortLink.general.ts` |
| `/slowmode-enable` | `src/bot/commands/Moderation/slowmode.moderation.ts` |
| `/snipe` | `src/bot/commands/General/snipe.general.ts` |
| `/stats` | `src/bot/commands/General/stats.general.ts` |
| `/status` | `src/bot/commands/Developer/status.developer.ts` |
| `/steal-sticker` | `src/bot/commands/Moderation/sticker.moderation.ts` |
| `/story` | `src/bot/commands/Community/story.community.ts` |
| `/streak` | `src/bot/commands/Community/streak.community.ts` |
| `/suggest` | `src/bot/commands/Community/suggest.community.ts` |
| `/suspicious` | `src/bot/commands/Moderation/suspicious.moderation.ts` |
| `/system` | `src/bot/commands/Developer/system.developer.ts` |
| `/test` | `src/bot/commands/Developer/test.developer.ts` |
| `/tic-tac-toe` | `src/bot/commands/Game/tictactoe.game.ts` |
| `/ticket` | `src/bot/commands/Moderation/ticket.moderation.ts` |
| `/time` | `src/bot/commands/General/time.general.ts` |
| `/timeout` | `src/bot/commands/Moderation/timeout.moderation.ts` |
| `/topic` | `src/bot/commands/Community/topic.community.ts` |
| `/translate` | `src/bot/commands/Community/translator.community.ts` |
| `/translate-consent` | `src/bot/commands/Community/translateConsent.community.ts` |
| `/trivia` | `src/bot/commands/Game/trivia.game.ts` |
| `/truth-or-dare` | `src/bot/commands/Game/truthordare.game.ts` |
| `/uptime` | `src/bot/commands/Developer/uptime.developer.ts` |
| `/userinfo` | `src/bot/commands/General/userinfo.general.ts` |
| `/verify` | `src/bot/commands/Moderation/verify.moderation.ts` |
| `/warn` | `src/bot/commands/Moderation/warn.moderation.ts` |
| `/weather` | `src/bot/commands/General/weather.general.ts` |
| `/webhook` | `src/bot/commands/Developer/webhook.developer.ts` |
| `/welcome` | `src/bot/commands/Moderation/welcome.moderation.ts` |
| `/word-chain` | `src/bot/commands/Game/wordChain.game.ts` |
| `/would-you-rather` | `src/bot/commands/Game/wouldyourather.game.ts` |

## Planned (not implemented yet, 0)

None. All 100 planned commands from issue #170 are implemented.

## Notes

- `src/bot/functions/commandHandler.function.ts` publishes exactly the locally registered commands and removes commands that no longer exist in the codebase from Discord.
- Owner-only developer commands require the database `ownerId` bot setting and fail closed when it is missing. Dynamic bot configuration (settings, limits, texts, feature flags) lives in the database `bot_setting` table and is changeable at runtime; environment variables are only for secrets and the database connection.
- Bot messages use Components V2 through `src/bot/components/v2.ts`, including the dangerous/administrative commands, the shared admin safety layer and the three former plain-text relays (`/impersonate` webhook relay, prefix `say <text>`, prefix `say dm`), converted by owner decision on 2026-12-25; the behaviour changes are documented in `docs/reference/components-v2-and-setup.md` (#172).
- `/setup` and the dashboard Setup page share one database-backed, bilingual (en/de) guild-settings source (locale, prefix, welcome, log channel, anti-link, join role).
- `/reminder` reminders are persisted in the database and rescheduled at bot startup (overdue ones are delivered immediately), so they survive restarts (#171/#172).
- `/mute` and `/deafen` are voice server-mute/deafen; for text channels use `/timeout`.
- `/channel` intentionally has no delete subcommand; deleting channels stays a manual action.
- `/feedback`, `/report` and `/ticket` store their entries in the existing database tables; `/history` and `/case` read stored warnings.
- Shared, unit-tested command logic lives in `src/bot/services/commandToolkit.service.ts`; the dangerous/administrative safety layer lives in `src/bot/services/adminGuard.service.ts` (fail-closed owner/admin checks, confirmation, rate limits, secret redaction, audit logging; `/eval`, raw database queries and restart are gated by database bot settings and off by default).
- Batch 2 (43 commands) guild feature settings (filter toggles, welcome channel/message, counting channel and count, verification role, anti-alt/raid protection) are database-backed: hydrated at bot startup from the per-guild `Prefix` row (`metadata.features`) and written through on every change, so they survive restarts (#171/#172). The durable runtime state (activity, XP, streaks, reputation, birthdays, marriages, quotes, notes, appeals, giveaways, the music queue, reaction roles, auto-translate preferences, short-link codes, game boards and reminders) is database-backed the same way (`metadata.state`, global state for short links/games/reminders) and hydrated at startup. Only marriage proposals, verify challenges, sniped messages and spam/raid windows stay ephemeral by design. Shared logic and tests: `src/bot/services/guildFeatures.service.ts`.
- Message filters (anti-caps/invite/attachment/mass-mention/spam/token and the rule-based `/mod-ai` check, master switch `/automod`) run in the `messageCreate` event; moderators with Manage Messages are exempt. `/anti-alt` and `/raid-protect` only alert moderators, they never kick.
- `/api` and `/logs` are bot-owner-only and read-only; `/logs` redacts token-shaped values. `/snipe` and `/note` are moderator-only.
- `/define` uses dictionaryapi.dev and `/weather` uses Open-Meteo (both without API keys); their base URLs and the weather language are database bot settings. `/music` manages a shared listening queue only; the bot ships no voice playback adapter and does not stream audio.
- `/auto-translate` only translates messages of members who opted in for themselves and needs the operator's own LibreTranslate server, like `/translate`.
- `/logging` stores the per-guild audit channel in the database as the shared `logChannelId` setup setting (the same setting `/setup` and the dashboard edit); the audit consumer and the moderation events read it from there, with the database `adminAuditChannelId` bot setting as global fallback (#172).
- Member-targeting moderation safeguards: `/ban`, `/kick`, `/timeout`, `/warn` and `/purge` require an explicit Components V2 confirmation naming the target and the consequence before anything changes; cancelling or letting the confirmation time out changes nothing. `/ban`, `/kick`, `/timeout`, `/warn`, `/mute`, `/deafen` and `/nickname` refuse self-targeting (except changing your own nickname), the bot, the guild owner and members at or above the actor's or the bot's highest role, and fail closed when a hierarchy position is unknown. Executed and failed actions are audit-logged with actor, target, reason and timestamp; the per-minute limits are the database bot settings `moderationActionsPerMinute` (default 10, per moderator) and `purgeActionsPerMinute` (default 3, per guild).
