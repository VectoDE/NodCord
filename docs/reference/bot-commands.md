# Discord bot commands

Status of every command file under `src/bot/commands`. The bot registers a command only when the file exports a valid `data` + `execute` module. Files marked as planned are deliberate placeholders: they export nothing, are skipped on startup and are never published to Discord.

Command names use kebab-case because Discord only allows lowercase slash-command names; planned names from issue #170 such as `/qrCode` therefore ship as `/qr-code`.

## Implemented (registered, 81)

| Command              | File                                                       |
| -------------------- | ---------------------------------------------------------- |
| `/addemoji`          | `src/bot/commands/Moderation/emoji.moderation.ts`          |
| `/afk`               | `src/bot/commands/Community/afk.community.ts`              |
| `/ai`                | `src/bot/commands/Community/aiChat.community.ts`           |
| `/anti-link`         | `src/bot/commands/Moderation/antiLink.moderation.ts`       |
| `/ascii`             | `src/bot/commands/Community/ascii.community.ts`            |
| `/audit`             | `src/bot/commands/Moderation/audit.moderation.ts`          |
| `/autoresponder`     | `src/bot/commands/Moderation/autoResponder.moderation.ts`  |
| `/avatar`            | `src/bot/commands/Community/avatar.community.ts`           |
| `/badges`            | `src/bot/commands/Community/badges.community.ts`           |
| `/ban`               | `src/bot/commands/Moderation/ban.moderation.ts`            |
| `/ban-word`          | `src/bot/commands/Moderation/banWord.moderation.ts`        |
| `/bot-banner`        | `src/bot/commands/Developer/bot.developer.ts`              |
| `/bug`               | `src/bot/commands/General/bug.general.ts`                  |
| `/button-builder`    | `src/bot/commands/Other/buttonBuilder.other.ts`            |
| `/buttons`           | `src/bot/commands/Other/buttons.other.ts`                  |
| `/calculate`         | `src/bot/commands/General/calculate.general.ts`            |
| `/case`              | `src/bot/commands/Moderation/case.moderation.ts`           |
| `/challenge`         | `src/bot/commands/Community/challenge.community.ts`        |
| `/channel`           | `src/bot/commands/Moderation/channel.moderation.ts`        |
| `/channelinfo`       | `src/bot/commands/General/channelinfo.general.ts`          |
| `/checkinvites`      | `src/bot/commands/General/invite.general.ts`               |
| `/color`             | `src/bot/commands/General/color.general.ts`                |
| `/compliment`        | `src/bot/commands/Community/compliment.community.ts`       |
| `/convert`           | `src/bot/commands/General/convert.general.ts`              |
| `/deafen`            | `src/bot/commands/Moderation/deafen.moderation.ts`         |
| `/embed-builder`     | `src/bot/commands/Other/embedBuilder.other.ts`             |
| `/embeds`            | `src/bot/commands/Other/embeds.other.ts`                   |
| `/emoji`             | `src/bot/commands/Community/emoji.community.ts`            |
| `/feedback`          | `src/bot/commands/Community/feedback.community.ts`         |
| `/fight`             | `src/bot/commands/Game/fight.game.ts`                      |
| `/generator`         | `src/bot/commands/General/generator.general.ts`            |
| `/guess-number`      | `src/bot/commands/Game/guessNumber.game.ts`                |
| `/help`              | `src/bot/commands/General/help.general.ts`                 |
| `/history`           | `src/bot/commands/Moderation/history.moderation.ts`        |
| `/impersonate`       | `src/bot/commands/Community/impersonate.community.ts`      |
| `/joinrole`          | `src/bot/commands/Moderation/joinRole.moderation.ts`       |
| `/kick`              | `src/bot/commands/Moderation/kick.moderation.ts`           |
| `/lock`              | `src/bot/commands/Moderation/lock.moderation.ts`           |
| `/membercount`       | `src/bot/commands/General/membercount.general.ts`          |
| `/mute`              | `src/bot/commands/Moderation/mute.moderation.ts`           |
| `/nickname`          | `src/bot/commands/Moderation/nickname.moderation.ts`       |
| `/permission`        | `src/bot/commands/Moderation/permission.moderation.ts`     |
| `/permissions`       | `src/bot/commands/Developer/permissions.developer.ts`      |
| `/ping`              | `src/bot/commands/General/ping.general.ts`                 |
| `/poll`              | `src/bot/commands/Community/poll.community.ts`             |
| `/profile`           | `src/bot/commands/Community/profile.community.ts`          |
| `/purge`             | `src/bot/commands/Moderation/purge.moderation.ts`          |
| `/qr-code`           | `src/bot/commands/General/qrCode.general.ts`               |
| `/quote`             | `src/bot/commands/General/quote.general.ts`                |
| `/race`              | `src/bot/commands/Game/race.game.ts`                       |
| `/reminder`          | `src/bot/commands/General/reminder.general.ts`             |
| `/report`            | `src/bot/commands/General/report.general.ts`               |
| `/roast`             | `src/bot/commands/Community/roast.community.ts`            |
| `/role-give`         | `src/bot/commands/Moderation/role.moderation.ts`           |
| `/roleinfo`          | `src/bot/commands/General/roleinfo.general.ts`             |
| `/rps`               | `src/bot/commands/Game/rps.game.ts`                        |
| `/serverinfo`        | `src/bot/commands/General/serverinfo.general.ts`           |
| `/shard`             | `src/bot/commands/Developer/shard.developer.ts`            |
| `/ship`              | `src/bot/commands/Game/ship.game.ts`                       |
| `/slowmode-enable`   | `src/bot/commands/Moderation/slowmode.moderation.ts`       |
| `/stats`             | `src/bot/commands/General/stats.general.ts`                |
| `/status`            | `src/bot/commands/Developer/status.developer.ts`           |
| `/steal-sticker`     | `src/bot/commands/Moderation/sticker.moderation.ts`        |
| `/story`             | `src/bot/commands/Community/story.community.ts`            |
| `/suggest`           | `src/bot/commands/Community/suggest.community.ts`          |
| `/suspicious`        | `src/bot/commands/Moderation/suspicious.moderation.ts`     |
| `/system`            | `src/bot/commands/Developer/system.developer.ts`           |
| `/test`              | `src/bot/commands/Developer/test.developer.ts`             |
| `/ticket`            | `src/bot/commands/Moderation/ticket.moderation.ts`         |
| `/time`              | `src/bot/commands/General/time.general.ts`                 |
| `/timeout`           | `src/bot/commands/Moderation/timeout.moderation.ts`        |
| `/topic`             | `src/bot/commands/Community/topic.community.ts`            |
| `/translate`         | `src/bot/commands/Community/translator.community.ts`       |
| `/translate-consent` | `src/bot/commands/Community/translateConsent.community.ts` |
| `/trivia`            | `src/bot/commands/Game/trivia.game.ts`                     |
| `/truth-or-dare`     | `src/bot/commands/Game/truthordare.game.ts`                |
| `/uptime`            | `src/bot/commands/Developer/uptime.developer.ts`           |
| `/userinfo`          | `src/bot/commands/General/userinfo.general.ts`             |
| `/warn`              | `src/bot/commands/Moderation/warn.moderation.ts`           |
| `/word-chain`        | `src/bot/commands/Game/wordChain.game.ts`                  |
| `/would-you-rather`  | `src/bot/commands/Game/wouldyourather.game.ts`             |

## Planned (not implemented yet, 51)

| File                                                        |
| ----------------------------------------------------------- |
| `src/bot/commands/Community/achievements.community.ts`      |
| `src/bot/commands/Community/activity.community.ts`          |
| `src/bot/commands/Community/autoTranslate.community.ts`     |
| `src/bot/commands/Community/birthday.community.ts`          |
| `src/bot/commands/Community/counting.community.ts`          |
| `src/bot/commands/Community/giveaway.community.ts`          |
| `src/bot/commands/Community/levels.community.ts`            |
| `src/bot/commands/Community/marry.community.ts`             |
| `src/bot/commands/Community/music.community.ts`             |
| `src/bot/commands/Community/quiz.community.ts`              |
| `src/bot/commands/Community/quoteWall.community.ts`         |
| `src/bot/commands/Community/reputation.community.ts`        |
| `src/bot/commands/Community/streak.community.ts`            |
| `src/bot/commands/Developer/api.developer.ts`               |
| `src/bot/commands/Developer/broadcast.developer.ts`         |
| `src/bot/commands/Developer/database.developer.ts`          |
| `src/bot/commands/Developer/deploy.developer.ts`            |
| `src/bot/commands/Developer/eval.developer.ts`              |
| `src/bot/commands/Developer/logs.developer.ts`              |
| `src/bot/commands/Developer/membership.developer.ts`        |
| `src/bot/commands/Developer/reload.developer.ts`            |
| `src/bot/commands/Developer/webhook.developer.ts`           |
| `src/bot/commands/Game/connect4.game.ts`                    |
| `src/bot/commands/Game/hangman.game.ts`                     |
| `src/bot/commands/Game/memeWar.game.ts`                     |
| `src/bot/commands/Game/tictactoe.game.ts`                   |
| `src/bot/commands/General/define.general.ts`                |
| `src/bot/commands/General/latest.general.ts`                |
| `src/bot/commands/General/shortLink.general.ts`             |
| `src/bot/commands/General/snipe.general.ts`                 |
| `src/bot/commands/General/weather.general.ts`               |
| `src/bot/commands/Moderation/antiAlt.moderation.ts`         |
| `src/bot/commands/Moderation/antiAttachment.moderation.ts`  |
| `src/bot/commands/Moderation/antiCaps.moderation.ts`        |
| `src/bot/commands/Moderation/antiInvite.moderation.ts`      |
| `src/bot/commands/Moderation/antiMassMention.moderation.ts` |
| `src/bot/commands/Moderation/antiSpam.moderation.ts`        |
| `src/bot/commands/Moderation/antiToken.moderation.ts`       |
| `src/bot/commands/Moderation/appeal.moderation.ts`          |
| `src/bot/commands/Moderation/autoMod.moderation.ts`         |
| `src/bot/commands/Moderation/backup.moderation.ts`          |
| `src/bot/commands/Moderation/logging.moderation.ts`         |
| `src/bot/commands/Moderation/modAi.moderation.ts`           |
| `src/bot/commands/Moderation/note.moderation.ts`            |
| `src/bot/commands/Moderation/nuke.moderation.ts`            |
| `src/bot/commands/Moderation/raidProtect.moderation.ts`     |
| `src/bot/commands/Moderation/reactionRole.moderation.ts`    |
| `src/bot/commands/Moderation/verify.moderation.ts`          |
| `src/bot/commands/Moderation/welcome.moderation.ts`         |
| `src/bot/commands/Other/modalBuilder.other.ts`              |
| `src/bot/commands/Other/modals.other.ts`                    |

## Notes

- Planned files start with a `// Planned command` marker so it is obvious that they are not broken code.
- Empty event placeholders under `src/bot/events` are skipped at startup as well (`eventHandler.function.ts`).
- `src/bot/functions/commandHandler.function.ts` publishes exactly the locally registered commands and removes commands that no longer exist in the codebase from Discord.
- Owner-only developer commands (`/system`, `/shard`, `/test`) require the `OWNER_ID` environment variable and fail closed when it is missing.
- `/reminder` keeps reminders in memory: they are delivered by DM while the bot runs and are lost on restart.
- `/mute` and `/deafen` are voice server-mute/deafen; for text channels use `/timeout`.
- `/channel` intentionally has no delete subcommand; deleting channels stays a manual action.
- `/feedback`, `/report` and `/ticket` store their entries in the existing database tables; `/history` and `/case` read stored warnings.
- Shared, unit-tested command logic lives in `src/bot/services/commandToolkit.service.ts`.
