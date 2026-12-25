import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import type { Guild, TextChannel } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  requireGuildAdmin,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

/**
 * /nuke — delete a text channel and recreate it with the same name, topic,
 * position, parent, slowmode, NSFW flag and permission overwrites. All
 * messages in the channel are lost.
 *
 * Guards: guild Administrator only, explicit confirmation naming the
 * channel, protected channels (system/rules/updates) refused, bot
 * permission check, per-guild rate limit, audit entry. The clone is created
 * before the original is deleted, so a failure never leaves the guild
 * without the channel.
 */

export function isProtectedChannel(guild: Guild, channelId: string): boolean {
  return [guild.systemChannelId, guild.rulesChannelId, guild.publicUpdatesChannelId].includes(
    channelId,
  );
}

const nukeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('nuke')
    .setDescription('Delete and recreate a channel, removing all its messages (admins only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Channel to nuke. Defaults to this channel.')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    ),
  async execute(interaction) {
    if (!(await requireGuildAdmin(interaction, 'nuke channels'))) return;
    if (!interaction.guild) return;
    if (!(await enforceRateLimit(interaction, 'nuke', 1, 300_000, 'guild'))) return;

    const chosen = interaction.options.getChannel('channel');
    const channel = (chosen ?? interaction.channel) as TextChannel | null;
    if (
      !channel ||
      (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement)
    ) {
      await interaction.reply(v2Payload('Only text channels can be nuked.', { ephemeral: true }));
      return;
    }
    if (isProtectedChannel(interaction.guild, channel.id)) {
      await interaction.reply(
        v2Payload(
          'This is a protected server channel (system/rules/updates) and cannot be nuked.',
          { ephemeral: true },
        ),
      );
      return;
    }
    const me = interaction.guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageChannels)) {
      await interaction.reply(
        v2Payload('I need the Manage Channels permission to nuke a channel.', { ephemeral: true }),
      );
      return;
    }

    const confirmed = await confirmDestructive(
      interaction,
      `Nuke #${channel.name}? The channel is deleted and recreated empty — every message in it is permanently lost.`,
      `Nuke #${channel.name}`,
    );
    if (!confirmed) return;

    const clone = await channel.clone({
      reason: `Nuked via /nuke by ${interaction.user.tag}`,
    });
    await channel.delete(`Nuked via /nuke by ${interaction.user.tag}`);
    await auditAdmin(
      interaction,
      'nuke',
      `guild=${interaction.guild.id} channel=${channel.name} oldId=${channel.id} newId=${clone.id}`,
    );
    await clone
      .send(
        v2Payload(`💥 Channel nuked by ${interaction.user}. All previous messages were deleted.`, {
          allowedMentions: { parse: [] },
        }),
      )
      .catch(() => undefined);
    await interaction
      .editReply(v2EditPayload(`Nuked #${channel.name}. New channel: <#${clone.id}>`))
      .catch(() => undefined);
  },
};

export default nukeCommand;
