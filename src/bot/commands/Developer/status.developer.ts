import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { formatDurationMs } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const statusCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Show bot status: servers, members, ping and uptime.'),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    const members = client.guilds.cache.reduce((sum, guild) => sum + guild.memberCount, 0);
    const card = new V2CardBuilder()
      .setColor('Green')
      .setTitle(t('bot.status.title'))
      .addFields(
        { name: t('bot.status.servers'), value: String(client.guilds.cache.size), inline: true },
        { name: t('bot.status.membersCached'), value: String(members), inline: true },
        { name: t('bot.status.commands'), value: String(client.commands.size), inline: true },
        {
          name: t('bot.status.gatewayPing'),
          value: `${Math.round(client.ws.ping)}ms`,
          inline: true,
        },
        { name: t('bot.status.uptime'), value: formatDurationMs(client.uptime ?? 0), inline: true },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default statusCommand;
