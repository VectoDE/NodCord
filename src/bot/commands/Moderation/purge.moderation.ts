import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { TextChannel } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const purgeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete a number of recent messages from a text channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('Number of messages to delete (max 100).')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload(t('bot.common.guildOnly'), { ephemeral: true }),
      );
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.purge.action') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const channel = interaction.channel;
    if (!channel || channel.type !== ChannelType.GuildText) {
      await interaction.reply(
        v2Payload(t('bot.purge.textOnly'), { ephemeral: true }),
      );
      return;
    }

    const amount = interaction.options.getInteger('amount', true);

    try {
      await (channel as TextChannel).bulkDelete(amount, true);
    } catch {
      await interaction.reply(
        v2Payload(t('bot.purge.failed'), { ephemeral: true }),
      );
      return;
    }

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(
        t(amount === 1 ? 'bot.purge.deletedOne' : 'bot.purge.deletedOther', { amount }),
      )
      .setTimestamp();

    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default purgeCommand;
