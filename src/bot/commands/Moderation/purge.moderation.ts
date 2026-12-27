import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload, v2Payload } from '@/bot/components/v2';
import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
} from '@/bot/services/adminGuard.service';
import { settingNumber } from '@/bot/services/botConfig.service';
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
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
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
      await interaction.reply(v2Payload(t('bot.purge.textOnly'), { ephemeral: true }));
      return;
    }

    const amount = interaction.options.getInteger('amount', true);

    if (
      !(await enforceRateLimit(
        interaction,
        'purge',
        settingNumber('purgeActionsPerMinute', 3, 1),
        60_000,
        'guild',
      ))
    ) {
      return;
    }

    const confirmed = await confirmDestructive(
      interaction,
      t('bot.admin.confirmPurge', { amount, channel: channel.id }),
    );
    if (!confirmed) return;

    let deletedCount = amount;
    try {
      const deleted = await (channel as TextChannel).bulkDelete(amount, true);
      deletedCount = deleted?.size ?? amount;
    } catch {
      await auditAdmin(
        interaction,
        'purge.failed',
        `guild=${interaction.guild.id} channel=${channel.id} amount=${amount}`,
      );
      await interaction.editReply(v2EditPayload(t('bot.purge.failed')));
      return;
    }

    await auditAdmin(
      interaction,
      'purge',
      `guild=${interaction.guild.id} channel=${channel.id} amount=${amount} deleted=${deletedCount}`,
    );

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(
        t(deletedCount === 1 ? 'bot.purge.deletedOne' : 'bot.purge.deletedOther', {
          amount: deletedCount,
        }),
      )
      .setTimestamp();

    await interaction.editReply(v2EditPayload(card));
  },
};

export default purgeCommand;
