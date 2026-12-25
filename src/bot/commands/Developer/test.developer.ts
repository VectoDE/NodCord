import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { settingString } from '@/bot/services/botConfig.service';
import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Safe self-check: reports what the running process can see. It runs no code,
 * touches no database and changes nothing.
 */
const testCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('test')
    .setDescription('Run a safe bot self-check. Bot owner only.'),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    const checks: Array<[string, boolean, string]> = [
      [
        t('bot.selfCheck.clientReady'),
        Boolean(client.user),
        client.user?.tag ?? t('bot.selfCheck.notReady'),
      ],
      [
        t('bot.selfCheck.gateway'),
        client.ws.ping >= 0,
        t('bot.selfCheck.ping', { ms: Math.round(client.ws.ping) }),
      ],
      [
        t('bot.selfCheck.commandsRegistered'),
        client.commands.size > 0,
        t('bot.selfCheck.commandsCount', { count: client.commands.size }),
      ],
      [
        t('bot.selfCheck.serversVisible'),
        client.guilds.cache.size > 0,
        t('bot.selfCheck.serversCount', { count: client.guilds.cache.size }),
      ],
      [
        t('bot.selfCheck.ownerConfigured'),
        Boolean(settingString('ownerId')),
        t('bot.selfCheck.ownerRequired'),
      ],
    ];
    const card = new V2CardBuilder()
      .setColor(checks.every(([, ok]) => ok) ? 'Green' : 'Orange')
      .setTitle(t('bot.selfCheck.title'))
      .setDescription(
        checks
          .map(([name, ok, detail]) =>
            t('bot.selfCheck.line', {
              status: ok ? t('bot.selfCheck.ok') : t('bot.selfCheck.failed'),
              name,
              detail,
            }),
          )
          .join('\n'),
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default testCommand;
