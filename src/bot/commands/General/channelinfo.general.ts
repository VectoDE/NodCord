import { ChannelType, EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { requireGuild } from '@/bot/services/commandToolkit.service';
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
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const channelId = interaction.options.getChannel('channel')?.id ?? interaction.channelId;
    const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
    if (!channel) {
      await interaction.reply({ content: 'That channel cannot be inspected.', ephemeral: true });
      return;
    }
    const created = channel.createdTimestamp
      ? `<t:${Math.floor(channel.createdTimestamp / 1000)}:R>`
      : 'Unknown';
    const embed = new EmbedBuilder()
      .setColor('Blurple')
      .setTitle(`#${channel.name}`)
      .addFields(
        { name: 'Type', value: ChannelType[channel.type] ?? String(channel.type), inline: true },
        { name: 'Created', value: created, inline: true },
        {
          name: 'Topic',
          value: 'topic' in channel && channel.topic ? channel.topic.slice(0, 1024) : 'No topic',
        },
        {
          name: 'Slowmode',
          value:
            'rateLimitPerUser' in channel && channel.rateLimitPerUser
              ? `${channel.rateLimitPerUser}s`
              : 'Off',
          inline: true,
        },
        {
          name: 'NSFW',
          value: 'nsfw' in channel && channel.nsfw ? 'Yes' : 'No',
          inline: true,
        },
      )
      .setFooter({ text: `Channel ID: ${channel.id}` })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export default channelInfoCommand;
