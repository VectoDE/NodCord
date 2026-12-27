import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Counting game: members post the next number in the counting channel.
 * Wrong numbers and double posts by the same member are deleted; the count
 * continues. The message handler enforces this (messageCreate event).
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('counting')
    .setDescription('Counting game channel setup and status.')
    .addSubcommand((sub) =>
      sub
        .setName('setup')
        .setDescription('Set the counting channel (moderators).')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Text channel for counting.')
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText),
        ),
    )
    .addSubcommand((sub) => sub.setName('status').setDescription('Show the current count.'))
    .addSubcommand((sub) =>
      sub.setName('reset').setDescription('Reset the count to zero (moderators).'),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const settings = getGuildSettings(interaction.guild.id);
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'status') {
      await interaction.reply(
        v2Payload(
          settings.countingChannelId
            ? t('bot.counting.status', {
                count: settings.countingCurrent,
                channel: `<#${settings.countingChannelId}>`,
                next: settings.countingCurrent + 1,
              })
            : t('bot.counting.notSetUp'),
        ),
      );
      return;
    }
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageGuild,
        t('bot.counting.action'),
      ))
    ) {
      return;
    }
    if (subcommand === 'setup') {
      const channel = interaction.options.getChannel('channel', true);
      settings.countingChannelId = channel.id;
      settings.countingCurrent = 0;
      settings.countingLastUserId = null;
      await interaction.reply(v2Payload(t('bot.counting.setup', { channel: `<#${channel.id}>` })));
      return;
    }
    settings.countingCurrent = 0;
    settings.countingLastUserId = null;
    await interaction.reply(v2Payload(t('bot.counting.reset')));
  },
};

export default command;
