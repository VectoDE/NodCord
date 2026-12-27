import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const shardCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('shard')
    .setDescription('Show shard information for this server. Bot owner only.'),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    const shardId = interaction.guild?.shardId ?? client.ws.shards.first()?.id ?? 0;
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.shard.title'))
      .addFields(
        { name: t('bot.shard.thisServer'), value: String(shardId), inline: true },
        { name: t('bot.shard.total'), value: String(client.ws.shards.size), inline: true },
        {
          name: t('bot.shard.gatewayPing'),
          value: `${Math.round(client.ws.ping)}ms`,
          inline: true,
        },
        {
          name: t('bot.shard.serversOnProcess'),
          value: String(client.guilds.cache.size),
          inline: true,
        },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default shardCommand;
