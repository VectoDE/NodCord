import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { TextChannel } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const MAX_SLOWMODE_SECONDS = 21_600; // 6 hours, Discord API maximum

const enableSlowmodeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('slowmode-enable')
    .setDescription('Enable slowmode in a channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption((option) =>
      option
        .setName('duration')
        .setDescription('Slowmode duration in seconds.')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(MAX_SLOWMODE_SECONDS),
    )
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Channel to apply slowmode (defaults to current channel).')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.moderation.channelAction') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const duration = interaction.options.getInteger('duration', true);
    const channel = interaction.options.getChannel('channel') ?? interaction.channel ?? null;

    if (!channel || channel.type !== ChannelType.GuildText) {
      await interaction.reply(v2Payload(t('bot.slowmode.invalidChannel'), { ephemeral: true }));
      return;
    }

    try {
      await (channel as TextChannel).setRateLimitPerUser(duration);
    } catch {
      await interaction.reply(v2Payload(t('bot.slowmode.updateFailed'), { ephemeral: true }));
      return;
    }

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(
        t(duration === 1 ? 'bot.slowmode.enabledOne' : 'bot.slowmode.enabledOther', {
          channel: String(channel),
          seconds: duration,
        }),
      )
      .setTimestamp();

    await interaction.reply(v2Payload(card));
  },
};

export default enableSlowmodeCommand;
