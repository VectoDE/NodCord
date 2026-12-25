import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Read-only API overview for the bot owner. It never creates, shows or
 * rotates API keys; key management stays in the dashboard.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('api')
    .setDescription('Show API status (bot owner only, read-only).'),
  async execute(interaction, client) {
    if (!(await requireBotOwner(interaction))) return;
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('🔌 API status')
      .addFields(
        { name: 'Discord gateway ping', value: `${client.ws.ping} ms`, inline: true },
        { name: 'Servers', value: String(client.guilds.cache.size), inline: true },
        {
          name: 'Registered commands',
          value: String(client.commands.size),
          inline: true,
        },
        {
          name: 'Key management',
          value: 'Dashboard only — this command never shows or creates API keys.',
        },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default command;
