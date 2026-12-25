import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Sets the channel that receives moderation log entries (filter deletions,
 * deleted messages, anti-alt and raid alerts).
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('logging')
    .setDescription('Configure the moderation log channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Send moderation logs to a channel.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Log channel.')
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText),
        ),
    )
    .addSubcommand((sub) => sub.setName('off').setDescription('Stop moderation logging.'))
    .addSubcommand((sub) => sub.setName('status').setDescription('Show the log channel.')),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(interaction, PermissionFlagsBits.ManageGuild, 'configure logging'))
    ) {
      return;
    }
    const settings = getGuildSettings(interaction.guild.id);
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'set') {
      const channel = interaction.options.getChannel('channel', true);
      settings.loggingChannelId = channel.id;
      await interaction.reply(
        v2Payload(`🧾 Moderation logs now go to <#${channel.id}>.`, { ephemeral: true }),
      );
      return;
    }
    if (subcommand === 'off') {
      settings.loggingChannelId = null;
      await interaction.reply(v2Payload('🧾 Moderation logging is off.', { ephemeral: true }));
      return;
    }
    await interaction.reply(
      v2Payload(
        settings.loggingChannelId
          ? `🧾 Moderation logs go to <#${settings.loggingChannelId}>.`
          : '🧾 Moderation logging is off. Set a channel with `/logging set`.',
        { ephemeral: true },
      ),
    );
  },
};

export default command;
