# Discord bot commands

Status of every command file under `src/bot/commands`. The bot registers a command only when the file exports a valid `data` + `execute` module. Files marked as planned are deliberate placeholders: they export nothing, are skipped on startup and are never published to Discord.

## Implemented (registered)

| Command              | File                                                       |
| -------------------- | ---------------------------------------------------------- |
| `/afk`               | `src/bot/commands/Community/afk.community.ts`              |
| `/ai`                | `src/bot/commands/Community/aiChat.community.ts`           |
| `/avatar`            | `src/bot/commands/Community/avatar.community.ts`           |
| `/emoji`             | `src/bot/commands/Community/emoji.community.ts`            |
| `/impersonate`       | `src/bot/commands/Community/impersonate.community.ts`      |
| `/translate-consent` | `src/bot/commands/Community/translateConsent.community.ts` |
| `/translate`         | `src/bot/commands/Community/translator.community.ts`       |
| `/bot-banner`        | `src/bot/commands/Developer/bot.developer.ts`              |
| `/bug`               | `src/bot/commands/General/bug.general.ts`                  |
| `/help`              | `src/bot/commands/General/help.general.ts`                 |
| `/checkinvites`      | `src/bot/commands/General/invite.general.ts`               |
| `/membercount`       | `src/bot/commands/General/membercount.general.ts`          |
| `/ping`              | `src/bot/commands/General/ping.general.ts`                 |
| `/serverinfo`        | `src/bot/commands/General/serverinfo.general.ts`           |
| `/stats`             | `src/bot/commands/General/stats.general.ts`                |
| `/userinfo`          | `src/bot/commands/General/userinfo.general.ts`             |
| `/anti-link`         | `src/bot/commands/Moderation/antiLink.moderation.ts`       |
| `/autoresponder`     | `src/bot/commands/Moderation/autoResponder.moderation.ts`  |
| `/ban`               | `src/bot/commands/Moderation/ban.moderation.ts`            |
| `/ban-word`          | `src/bot/commands/Moderation/banWord.moderation.ts`        |
| `/addemoji`          | `src/bot/commands/Moderation/emoji.moderation.ts`          |
| `/joinrole`          | `src/bot/commands/Moderation/joinRole.moderation.ts`       |
| `/kick`              | `src/bot/commands/Moderation/kick.moderation.ts`           |
| `/lock`              | `src/bot/commands/Moderation/lock.moderation.ts`           |
| `/purge`             | `src/bot/commands/Moderation/purge.moderation.ts`          |
| `/role-give`         | `src/bot/commands/Moderation/role.moderation.ts`           |
| `/slowmode-enable`   | `src/bot/commands/Moderation/slowmode.moderation.ts`       |
| `/steal-sticker`     | `src/bot/commands/Moderation/sticker.moderation.ts`        |
| `/timeout`           | `src/bot/commands/Moderation/timeout.moderation.ts`        |
| `/warn`              | `src/bot/commands/Moderation/warn.moderation.ts`           |
| `/buttons`           | `src/bot/commands/Other/buttons.other.ts`                  |
| `/card-builder`      | `src/bot/commands/Other/embedBuilder.other.ts`             |
| `/setup`             | `src/bot/commands/General/setup.general.ts`                |

## Planned (not implemented yet)

| File                                                        |
| ----------------------------------------------------------- |
| `src/bot/commands/Community/achievements.community.ts`      |
| `src/bot/commands/Community/activity.community.ts`          |
| `src/bot/commands/Community/ascii.community.ts`             |
| `src/bot/commands/Community/autoTranslate.community.ts`     |
| `src/bot/commands/Community/badges.community.ts`            |
| `src/bot/commands/Community/birthday.community.ts`          |
| `src/bot/commands/Community/challenge.community.ts`         |
| `src/bot/commands/Community/compliment.community.ts`        |
| `src/bot/commands/Community/counting.community.ts`          |
| `src/bot/commands/Community/feedback.community.ts`          |
| `src/bot/commands/Community/giveaway.community.ts`          |
| `src/bot/commands/Community/levels.community.ts`            |
| `src/bot/commands/Community/marry.community.ts`             |
| `src/bot/commands/Community/music.community.ts`             |
| `src/bot/commands/Community/poll.community.ts`              |
| `src/bot/commands/Community/profile.community.ts`           |
| `src/bot/commands/Community/quiz.community.ts`              |
| `src/bot/commands/Community/quoteWall.community.ts`         |
| `src/bot/commands/Community/reputation.community.ts`        |
| `src/bot/commands/Community/roast.community.ts`             |
| `src/bot/commands/Community/story.community.ts`             |
| `src/bot/commands/Community/streak.community.ts`            |
| `src/bot/commands/Community/suggest.community.ts`           |
| `src/bot/commands/Community/topic.community.ts`             |
| `src/bot/commands/Developer/api.developer.ts`               |
| `src/bot/commands/Developer/broadcast.developer.ts`         |
| `src/bot/commands/Developer/database.developer.ts`          |
| `src/bot/commands/Developer/deploy.developer.ts`            |
| `src/bot/commands/Developer/eval.developer.ts`              |
| `src/bot/commands/Developer/logs.developer.ts`              |
| `src/bot/commands/Developer/membership.developer.ts`        |
| `src/bot/commands/Developer/permissions.developer.ts`       |
| `src/bot/commands/Developer/reload.developer.ts`            |
| `src/bot/commands/Developer/shard.developer.ts`             |
| `src/bot/commands/Developer/status.developer.ts`            |
| `src/bot/commands/Developer/system.developer.ts`            |
| `src/bot/commands/Developer/test.developer.ts`              |
| `src/bot/commands/Developer/uptime.developer.ts`            |
| `src/bot/commands/Developer/webhook.developer.ts`           |
| `src/bot/commands/Game/connect4.game.ts`                    |
| `src/bot/commands/Game/fight.game.ts`                       |
| `src/bot/commands/Game/guessNumber.game.ts`                 |
| `src/bot/commands/Game/hangman.game.ts`                     |
| `src/bot/commands/Game/memeWar.game.ts`                     |
| `src/bot/commands/Game/race.game.ts`                        |
| `src/bot/commands/Game/rps.game.ts`                         |
| `src/bot/commands/Game/ship.game.ts`                        |
| `src/bot/commands/Game/tictactoe.game.ts`                   |
| `src/bot/commands/Game/trivia.game.ts`                      |
| `src/bot/commands/Game/truthordare.game.ts`                 |
| `src/bot/commands/Game/wordChain.game.ts`                   |
| `src/bot/commands/Game/wouldyourather.game.ts`              |
| `src/bot/commands/General/calculate.general.ts`             |
| `src/bot/commands/General/channelinfo.general.ts`           |
| `src/bot/commands/General/color.general.ts`                 |
| `src/bot/commands/General/convert.general.ts`               |
| `src/bot/commands/General/define.general.ts`                |
| `src/bot/commands/General/generator.general.ts`             |
| `src/bot/commands/General/latest.general.ts`                |
| `src/bot/commands/General/qrCode.general.ts`                |
| `src/bot/commands/General/quote.general.ts`                 |
| `src/bot/commands/General/reminder.general.ts`              |
| `src/bot/commands/General/report.general.ts`                |
| `src/bot/commands/General/roleinfo.general.ts`              |
| `src/bot/commands/General/shortLink.general.ts`             |
| `src/bot/commands/General/snipe.general.ts`                 |
| `src/bot/commands/General/time.general.ts`                  |
| `src/bot/commands/General/weather.general.ts`               |
| `src/bot/commands/Moderation/antiAlt.moderation.ts`         |
| `src/bot/commands/Moderation/antiAttachment.moderation.ts`  |
| `src/bot/commands/Moderation/antiCaps.moderation.ts`        |
| `src/bot/commands/Moderation/antiInvite.moderation.ts`      |
| `src/bot/commands/Moderation/antiMassMention.moderation.ts` |
| `src/bot/commands/Moderation/antiSpam.moderation.ts`        |
| `src/bot/commands/Moderation/antiToken.moderation.ts`       |
| `src/bot/commands/Moderation/appeal.moderation.ts`          |
| `src/bot/commands/Moderation/audit.moderation.ts`           |
| `src/bot/commands/Moderation/autoMod.moderation.ts`         |
| `src/bot/commands/Moderation/backup.moderation.ts`          |
| `src/bot/commands/Moderation/case.moderation.ts`            |
| `src/bot/commands/Moderation/channel.moderation.ts`         |
| `src/bot/commands/Moderation/deafen.moderation.ts`          |
| `src/bot/commands/Moderation/history.moderation.ts`         |
| `src/bot/commands/Moderation/logging.moderation.ts`         |
| `src/bot/commands/Moderation/modAi.moderation.ts`           |
| `src/bot/commands/Moderation/mute.moderation.ts`            |
| `src/bot/commands/Moderation/nickname.moderation.ts`        |
| `src/bot/commands/Moderation/note.moderation.ts`            |
| `src/bot/commands/Moderation/nuke.moderation.ts`            |
| `src/bot/commands/Moderation/permission.moderation.ts`      |
| `src/bot/commands/Moderation/raidProtect.moderation.ts`     |
| `src/bot/commands/Moderation/reactionRole.moderation.ts`    |
| `src/bot/commands/Moderation/suspicious.moderation.ts`      |
| `src/bot/commands/Moderation/ticket.moderation.ts`          |
| `src/bot/commands/Moderation/verify.moderation.ts`          |
| `src/bot/commands/Moderation/welcome.moderation.ts`         |
| `src/bot/commands/Other/buttonBuilder.other.ts`             |
| `src/bot/commands/Other/embeds.other.ts`                    |
| `src/bot/commands/Other/modalBuilder.other.ts`              |
| `src/bot/commands/Other/modals.other.ts`                    |

## Notes

- Planned files start with a `// Planned command` marker so it is obvious that they are not broken code.
- Empty event placeholders under `src/bot/events` are skipped at startup as well (`eventHandler.function.ts`).
- `src/bot/functions/commandHandler.function.ts` publishes exactly the locally registered commands and removes commands that no longer exist in the codebase from Discord.
