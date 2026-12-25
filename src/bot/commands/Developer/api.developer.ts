import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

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
    const embed = new EmbedBuilder()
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
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default command;
