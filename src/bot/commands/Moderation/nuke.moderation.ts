import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import type { Guild, TextChannel } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  requireGuildAdmin,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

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
    const t = translatorForInteraction(interaction);
    if (!(await requireGuildAdmin(interaction, t('bot.nuke.action')))) return;
    if (!interaction.guild) return;
    if (!(await enforceRateLimit(interaction, 'nuke', 1, 300_000, 'guild'))) return;

    const chosen = interaction.options.getChannel('channel');
    const channel = (chosen ?? interaction.channel) as TextChannel | null;
    if (
      !channel ||
      (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement)
    ) {
      await interaction.reply(v2Payload(t('bot.nuke.textOnly'), { ephemeral: true }));
      return;
    }
    if (isProtectedChannel(interaction.guild, channel.id)) {
      await interaction.reply(v2Payload(t('bot.nuke.protectedChannel'), { ephemeral: true }));
      return;
    }
    const me = interaction.guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageChannels)) {
      await interaction.reply(v2Payload(t('bot.nuke.needPermission'), { ephemeral: true }));
      return;
    }

    const confirmed = await confirmDestructive(
      interaction,
      t('bot.nuke.prompt', { channel: channel.name }),
      t('bot.nuke.button', { channel: channel.name }),
    );
    if (!confirmed) return;

    const auditReason = t('bot.nuke.auditReason', { user: interaction.user.tag });
    const clone = await channel.clone({ reason: auditReason });
    await channel.delete(auditReason);
    await auditAdmin(
      interaction,
      'nuke',
      `guild=${interaction.guild.id} channel=${channel.name} oldId=${channel.id} newId=${clone.id}`,
    );
    await clone
      .send(
        v2Payload(t('bot.nuke.announcement', { user: String(interaction.user) }), {
          allowedMentions: { parse: [] },
        }),
      )
      .catch(() => undefined);
    await interaction
      .editReply(
        v2EditPayload(t('bot.nuke.done', { channel: channel.name, newChannelId: clone.id })),
      )
      .catch(() => undefined);
  },
};

export default nukeCommand;
