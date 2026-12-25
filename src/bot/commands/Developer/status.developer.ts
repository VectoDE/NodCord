import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { formatDurationMs } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const statusCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Show bot status: servers, members, ping and uptime.'),
  async execute(interaction, client) {
    const members = client.guilds.cache.reduce((sum, guild) => sum + guild.memberCount, 0);
    const card = new V2CardBuilder()
      .setColor('Green')
      .setTitle('🟢 Bot status')
      .addFields(
        { name: 'Servers', value: String(client.guilds.cache.size), inline: true },
        { name: 'Members (cached)', value: String(members), inline: true },
        { name: 'Commands', value: String(client.commands.size), inline: true },
        { name: 'Gateway ping', value: `${Math.round(client.ws.ping)}ms`, inline: true },
        { name: 'Uptime', value: formatDurationMs(client.uptime ?? 0), inline: true },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default statusCommand;
