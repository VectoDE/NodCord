import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { settingString } from '@/bot/services/botConfig.service';
import { requireBotOwner } from '@/bot/services/commandToolkit.service';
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
    if (!(await requireBotOwner(interaction))) return;
    const checks: Array<[string, boolean, string]> = [
      ['Client user ready', Boolean(client.user), client.user?.tag ?? 'not ready'],
      ['Gateway connected', client.ws.ping >= 0, `${Math.round(client.ws.ping)}ms ping`],
      ['Commands registered', client.commands.size > 0, `${client.commands.size} commands`],
      ['Servers visible', client.guilds.cache.size > 0, `${client.guilds.cache.size} servers`],
      [
        'ownerId setting configured',
        Boolean(settingString('ownerId')),
        'required for owner commands',
      ],
    ];
    const card = new V2CardBuilder()
      .setColor(checks.every(([, ok]) => ok) ? 'Green' : 'Orange')
      .setTitle('Self-check')
      .setDescription(
        checks
          .map(([name, ok, detail]) => `${ok ? 'OK' : 'Failed'}: **${name}** — ${detail}`)
          .join('\n'),
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default testCommand;
