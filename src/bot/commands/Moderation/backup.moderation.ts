import {
  AttachmentBuilder,
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  requireGuildAdmin,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import { isDiscordAttachmentUrl } from '@/utils/discordAttachmentUrl.util';

import type { SlashCommandModule } from '@/bot/types';

/**
 * /backup — guild structure backup/restore (guild admins only).
 * - create: JSON snapshot of roles and channels (names, topics, positions,
 *   permission overwrites) as an ephemeral attachment. No messages, no
 *   member data, no secrets.
 * - restore: additive only — recreates roles/channels that are missing by
 *   name, never deletes or overwrites existing structure. The uploaded file
 *   is size- and schema-validated and the restore needs confirmation.
 */

export interface GuildBackup {
  version: 1;
  guildId: string;
  guildName: string;
  createdAt: string;
  roles: Array<{
    name: string;
    color: number;
    hoist: boolean;
    mentionable: boolean;
    permissions: string;
    position: number;
  }>;
  channels: Array<{
    name: string;
    type: number;
    topic: string | null;
    position: number;
    parentName: string | null;
    nsfw: boolean;
    rateLimitPerUser: number;
  }>;
}

const MAX_BACKUP_BYTES = 1_000_000;
const MAX_BACKUP_ENTRIES = 500;

/** Validates an uploaded backup. Returns the backup or an error message key. */
export function parseGuildBackup(raw: string): GuildBackup | MessageKey {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return 'bot.backup.error.notJson';
  }
  if (!parsed || typeof parsed !== 'object') return 'bot.backup.error.notObject';
  const backup = parsed as Partial<GuildBackup>;
  if (backup.version !== 1) return 'bot.backup.error.unsupportedVersion';
  if (!Array.isArray(backup.roles) || !Array.isArray(backup.channels)) {
    return 'bot.backup.error.missingArrays';
  }
  if (backup.roles.length > MAX_BACKUP_ENTRIES || backup.channels.length > MAX_BACKUP_ENTRIES) {
    return 'bot.backup.error.tooManyEntries';
  }
  for (const role of backup.roles) {
    if (typeof role?.name !== 'string' || role.name.length > 100)
      return 'bot.backup.error.invalidRole';
  }
  for (const channel of backup.channels) {
    if (typeof channel?.name !== 'string' || channel.name.length > 100) {
      return 'bot.backup.error.invalidChannel';
    }
    if (
      channel.type !== ChannelType.GuildText &&
      channel.type !== ChannelType.GuildAnnouncement &&
      channel.type !== ChannelType.GuildCategory &&
      channel.type !== ChannelType.GuildVoice
    ) {
      return 'bot.backup.error.unsupportedChannelType';
    }
  }
  return backup as GuildBackup;
}

const backupCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('backup')
    .setDescription("Back up or restore this server's structure (administrators only).")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub.setName('create').setDescription('Create a JSON backup of roles and channels.'),
    )
    .addSubcommand((sub) =>
      sub
        .setName('restore')
        .setDescription('Recreate missing roles/channels from a backup file (additive).')
        .addAttachmentOption((option) =>
          option.setName('file').setDescription('The backup JSON file.').setRequired(true),
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuildAdmin(interaction, t('bot.backup.action')))) return;
    if (!interaction.guild) return;
    if (!(await enforceRateLimit(interaction, 'backup', 3, 300_000, 'guild'))) return;
    const guild = interaction.guild;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'create') {
      const backup: GuildBackup = {
        version: 1,
        guildId: guild.id,
        guildName: guild.name,
        createdAt: new Date().toISOString(),
        roles: [...guild.roles.cache.values()]
          .filter((role) => role.id !== guild.id && !role.managed)
          .sort((a, b) => b.position - a.position)
          .map((role) => ({
            name: role.name,
            color: role.color,
            hoist: role.hoist,
            mentionable: role.mentionable,
            permissions: role.permissions.bitfield.toString(),
            position: role.position,
          })),
        channels: [...guild.channels.cache.values()]
          .filter((channel) => !channel.isThread())
          .sort((a, b) => a.position - b.position)
          .map((channel) => ({
            name: channel.name,
            type: channel.type,
            topic: 'topic' in channel ? (channel.topic ?? null) : null,
            position: channel.position,
            parentName: channel.parent?.name ?? null,
            nsfw: 'nsfw' in channel ? Boolean(channel.nsfw) : false,
            rateLimitPerUser: 'rateLimitPerUser' in channel ? (channel.rateLimitPerUser ?? 0) : 0,
          })),
      };
      const attachment = new AttachmentBuilder(Buffer.from(JSON.stringify(backup, null, 2)), {
        name: `nodcord-backup-${guild.id}.json`,
      });
      await auditAdmin(
        interaction,
        'backup.create',
        `guild=${guild.id} roles=${backup.roles.length} channels=${backup.channels.length}`,
      );
      await interaction.reply({
        ...v2Payload(
          t('bot.backup.created', {
            roles: backup.roles.length,
            channels: backup.channels.length,
          }),
          { ephemeral: true },
        ),
        files: [attachment],
      });
      return;
    }

    const file = interaction.options.getAttachment('file', true);
    if (!isDiscordAttachmentUrl(file.url)) {
      await interaction.reply(v2Payload(t('bot.backup.downloadFailed'), { ephemeral: true }));
      return;
    }
    if (file.size > MAX_BACKUP_BYTES) {
      await interaction.reply(v2Payload(t('bot.backup.tooLarge'), { ephemeral: true }));
      return;
    }
    const response = await fetch(file.url, { signal: AbortSignal.timeout(10_000) }).catch(
      () => null,
    );
    if (!response?.ok) {
      await interaction.reply(v2Payload(t('bot.backup.downloadFailed'), { ephemeral: true }));
      return;
    }
    const raw = await response.text();
    if (raw.length > MAX_BACKUP_BYTES) {
      await interaction.reply(v2Payload(t('bot.backup.tooLarge'), { ephemeral: true }));
      return;
    }
    const parsed = parseGuildBackup(raw);
    if (typeof parsed === 'string') {
      await interaction.reply(
        v2Payload(t('bot.backup.invalid', { error: t(parsed) }), { ephemeral: true }),
      );
      return;
    }
    const missingRoles = parsed.roles.filter(
      (role) => !guild.roles.cache.some((existing) => existing.name === role.name),
    );
    const missingChannels = parsed.channels.filter(
      (channel) => !guild.channels.cache.some((existing) => existing.name === channel.name),
    );
    if (missingRoles.length === 0 && missingChannels.length === 0) {
      await interaction.reply(v2Payload(t('bot.backup.nothingToRestore'), { ephemeral: true }));
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.backup.restorePrompt', {
        guildName: truncate(parsed.guildName ?? '', 60),
        roles: missingRoles.length,
        channels: missingChannels.length,
      }),
      t('bot.backup.restoreButton'),
    );
    if (!confirmed) return;

    let createdRoles = 0;
    for (const role of missingRoles) {
      try {
        await guild.roles.create({
          name: role.name,
          color: role.color,
          hoist: role.hoist,
          mentionable: role.mentionable,
          permissions: BigInt(role.permissions),
          reason: t('bot.backup.restoreReason', { user: interaction.user.tag }),
        });
        createdRoles += 1;
      } catch {
        // Skip roles Discord rejects (e.g. permissions above the bot).
      }
    }
    let createdChannels = 0;
    const categories = missingChannels.filter(
      (channel) => channel.type === ChannelType.GuildCategory,
    );
    const rest = missingChannels.filter((channel) => channel.type !== ChannelType.GuildCategory);
    for (const channel of [...categories, ...rest]) {
      try {
        const parent = channel.parentName
          ? guild.channels.cache.find(
              (existing) =>
                existing.name === channel.parentName && existing.type === ChannelType.GuildCategory,
            )
          : undefined;
        await guild.channels.create({
          name: channel.name,
          type: channel.type as ChannelType.GuildText,
          ...(channel.topic ? { topic: channel.topic } : {}),
          ...(parent ? { parent: parent.id } : {}),
          reason: t('bot.backup.restoreReason', { user: interaction.user.tag }),
        });
        createdChannels += 1;
      } catch {
        // Skip channels Discord rejects.
      }
    }
    await auditAdmin(
      interaction,
      'backup.restore',
      `guild=${guild.id} roles=${createdRoles}/${missingRoles.length} channels=${createdChannels}/${missingChannels.length}`,
    );
    await interaction.editReply(
      v2EditPayload(
        t('bot.backup.restoreFinished', {
          createdRoles,
          missingRoles: missingRoles.length,
          createdChannels,
          missingChannels: missingChannels.length,
        }),
      ),
    );
  },
};

export default backupCommand;
