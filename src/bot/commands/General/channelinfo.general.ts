import { ChannelType, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const channelInfoCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('channelinfo')
    .setDescription('Display information about a channel.')
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('The channel to inspect. Defaults to this channel.')
        .setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const channelId = interaction.options.getChannel('channel')?.id ?? interaction.channelId;
    const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
    if (!channel) {
      await interaction.reply(v2Payload(t('bot.channelinfo.notInspectable'), { ephemeral: true }));
      return;
    }
    const created = channel.createdTimestamp
      ? `<t:${Math.floor(channel.createdTimestamp / 1000)}:R>`
      : t('bot.common.unknown');
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(`#${channel.name}`)
      .addFields(
        {
          name: t('bot.channelinfo.type'),
          value: ChannelType[channel.type] ?? String(channel.type),
          inline: true,
        },
        { name: t('bot.common.created'), value: created, inline: true },
        {
          name: t('bot.channelinfo.topic'),
          value:
            'topic' in channel && channel.topic
              ? channel.topic.slice(0, 1024)
              : t('bot.channelinfo.noTopic'),
        },
        {
          name: t('bot.channelinfo.slowmode'),
          value:
            'rateLimitPerUser' in channel && channel.rateLimitPerUser
              ? `${channel.rateLimitPerUser}s`
              : t('bot.channelinfo.off'),
          inline: true,
        },
        {
          name: t('bot.channelinfo.nsfw'),
          value: t('nsfw' in channel && channel.nsfw ? 'bot.common.yes' : 'bot.common.no'),
          inline: true,
        },
      )
      .setFooter({ text: t('bot.channelinfo.footer', { id: channel.id }) })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default channelInfoCommand;
