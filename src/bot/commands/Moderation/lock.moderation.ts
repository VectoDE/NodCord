import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { NewsChannel, TextChannel } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const lockCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock a text channel for @everyone.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Choose the channel to lock.')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true),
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

    const channel = interaction.options.getChannel('channel', true);
    if (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) {
      await interaction.reply(v2Payload(t('bot.lock.textOnly'), { ephemeral: true }));
      return;
    }

    const guildChannel =
      channel.type === ChannelType.GuildText ? (channel as TextChannel) : (channel as NewsChannel);

    try {
      await guildChannel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
        SendMessages: false,
      });
    } catch {
      await interaction.reply(v2Payload(t('bot.lock.updateFailed'), { ephemeral: true }));
      return;
    }

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(t('bot.lock.locked', { channel: String(guildChannel) }))
      .setTimestamp();

    await interaction.reply(v2Payload(card));
  },
};

export default lockCommand;
