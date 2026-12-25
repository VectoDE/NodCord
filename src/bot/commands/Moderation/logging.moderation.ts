import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  enforceRateLimit,
  loggingChannels,
  requireGuildAdmin,
} from '@/bot/services/adminGuard.service';
import { v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

/**
 * /logging — configure where administrative audit entries are posted for
 * this guild (guild admins only). The setting is kept in memory and falls
 * back to the adminAuditChannelId bot setting (database); audit entries are always written to the
 * structured log and the database log table as well.
 */

const loggingCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('logging')
    .setDescription('Configure the audit-log channel (administrators only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) => sub.setName('status').setDescription('Show the current setting.'))
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Post audit entries to a channel.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('The audit channel.')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('disable').setDescription('Stop posting audit entries to a channel.'),
    )
    .addSubcommand((sub) => sub.setName('test').setDescription('Send a test audit entry.')),
  async execute(interaction) {
    if (!(await requireGuildAdmin(interaction, 'configure audit logging'))) return;
    if (!interaction.guild) return;
    if (!(await enforceRateLimit(interaction, 'logging', 10, 60_000, 'guild'))) return;
    const guildId = interaction.guild.id;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'status') {
      const channelId = loggingChannels.get(guildId);
      await interaction.reply(
        v2Payload(
          channelId
            ? `Audit entries are posted to <#${channelId}>.`
            : 'No audit channel set for this server. Entries still go to the bot log and database.',
          { ephemeral: true },
        ),
      );
      return;
    }

    if (subcommand === 'set') {
      const channel = interaction.options.getChannel('channel', true);
      loggingChannels.set(guildId, channel.id);
      await auditAdmin(interaction, 'logging.set', `guild=${guildId} channel=${channel.id}`);
      await interaction.reply(
        v2Payload(
          `Audit entries will be posted to <#${channel.id}>. The setting is kept in memory and resets on restart.`,
          { ephemeral: true },
        ),
      );
      return;
    }

    if (subcommand === 'disable') {
      loggingChannels.delete(guildId);
      await auditAdmin(interaction, 'logging.disable', `guild=${guildId}`);
      await interaction.reply(
        v2Payload('Audit channel disabled for this server.', { ephemeral: true }),
      );
      return;
    }

    await auditAdmin(interaction, 'logging.test', `guild=${guildId} test entry`);
    await interaction.reply(
      v2Payload(
        loggingChannels.has(guildId)
          ? 'Test audit entry sent to the configured channel.'
          : 'Test audit entry written to the bot log and database (no channel configured).',
        { ephemeral: true },
      ),
    );
  },
};

export default loggingCommand;
