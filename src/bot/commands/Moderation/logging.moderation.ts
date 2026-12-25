import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { auditAdmin, enforceRateLimit, requireGuildAdmin } from '@/bot/services/adminGuard.service';
import { v2Payload } from '@/bot/components/v2';
import {
  applyGuildSettingsPatch,
  type GuildSettingsRepository,
} from '@/bot/settings/guildSettings';
import { createTranslator, resolveLocale } from '@/i18n';
import prismaGuildSettingsRepository from '@/services/guildSettings.service';

import type { SlashCommandModule } from '@/bot/types';

/**
 * /logging — configure where administrative audit entries are posted for
 * this guild (guild admins only). The channel is the shared `logChannelId`
 * guild setting stored in the database (#172), the same setting /setup
 * and the dashboard Setup page edit, so it survives restarts and the
 * audit consumer in `adminGuard.service` reads it from there. Audit
 * entries are always written to the structured log and the database log
 * table as well.
 */

export async function getLoggingChannelId(
  guildId: string,
  repository: GuildSettingsRepository = prismaGuildSettingsRepository,
): Promise<string | null> {
  const settings = await repository.load(guildId);
  return settings.logChannelId;
}

export async function setLoggingChannelId(
  guildId: string,
  channelId: string | null,
  repository: GuildSettingsRepository = prismaGuildSettingsRepository,
): Promise<boolean> {
  const result = await applyGuildSettingsPatch(repository, guildId, {
    logChannelId: channelId,
  });
  return result.ok;
}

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
    const t = createTranslator(resolveLocale(interaction.locale, interaction.guildLocale));

    if (subcommand === 'status') {
      const channelId = await getLoggingChannelId(guildId);
      await interaction.reply(
        v2Payload(
          channelId
            ? t('bot.logging.statusSet', { channel: channelId })
            : t('bot.logging.statusUnset'),
          { ephemeral: true },
        ),
      );
      return;
    }

    if (subcommand === 'set') {
      const channel = interaction.options.getChannel('channel', true);
      await setLoggingChannelId(guildId, channel.id);
      await auditAdmin(interaction, 'logging.set', `guild=${guildId} channel=${channel.id}`);
      await interaction.reply(
        v2Payload(t('bot.logging.setDone', { channel: channel.id }), { ephemeral: true }),
      );
      return;
    }

    if (subcommand === 'disable') {
      await setLoggingChannelId(guildId, null);
      await auditAdmin(interaction, 'logging.disable', `guild=${guildId}`);
      await interaction.reply(v2Payload(t('bot.logging.disabled'), { ephemeral: true }));
      return;
    }

    const channelId = await getLoggingChannelId(guildId);
    await auditAdmin(interaction, 'logging.test', `guild=${guildId} test entry`);
    await interaction.reply(
      v2Payload(channelId ? t('bot.logging.testSent') : t('bot.logging.testNoChannel'), {
        ephemeral: true,
      }),
    );
  },
};

export default loggingCommand;
