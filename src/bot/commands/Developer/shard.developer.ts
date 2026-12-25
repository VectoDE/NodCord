import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const shardCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('shard')
    .setDescription('Show shard information for this server. Bot owner only.'),
  async execute(interaction, client) {
    if (!(await requireBotOwner(interaction))) return;
    const shardId = interaction.guild?.shardId ?? client.ws.shards.first()?.id ?? 0;
    const embed = new EmbedBuilder()
      .setColor('Blurple')
      .setTitle('🧩 Shards')
      .addFields(
        { name: 'This server is on shard', value: String(shardId), inline: true },
        { name: 'Total shards', value: String(client.ws.shards.size), inline: true },
        { name: 'Gateway ping', value: `${Math.round(client.ws.ping)}ms`, inline: true },
        {
          name: 'Servers on this process',
          value: String(client.guilds.cache.size),
          inline: true,
        },
      )
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default shardCommand;
