import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { auditAdmin, requireMemberHierarchy } from '@/bot/services/adminGuard.service';
import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Server-mutes a member in voice channels. For text channels use /timeout,
 * which already exists.
 */
const muteCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Server-mute or unmute a member in voice channels.')
    .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member.').setRequired(true),
    )
    .addBooleanOption((option) =>
      option
        .setName('muted')
        .setDescription('True to mute, false to unmute. Defaults to true.')
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Reason for the audit log.')
        .setRequired(false)
        .setMaxLength(400),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (!(await requirePermission(interaction, PermissionFlagsBits.MuteMembers, 'mute members'))) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const muted = interaction.options.getBoolean('muted') ?? true;
    const reason = interaction.options.getString('reason')?.trim() || 'No reason provided.';
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload('I could not find that member in this server.', { ephemeral: true }),
      );
      return;
    }
    if (!(await requireMemberHierarchy(interaction, member, user.id, user.tag))) return;
    if (!member.voice.channel) {
      await interaction.reply(
        v2Payload('That member is not connected to a voice channel.', { ephemeral: true }),
      );
      return;
    }
    try {
      await member.voice.setMute(muted, reason);
    } catch {
      await auditAdmin(
        interaction,
        'mute.failed',
        `guild=${interaction.guild.id} target=${user.id} muted=${muted} reason=${reason}`,
      );
      await interaction.reply(
        v2Payload('I was unable to change that voice mute.', { ephemeral: true }),
      );
      return;
    }
    await auditAdmin(
      interaction,
      muted ? 'mute' : 'unmute',
      `guild=${interaction.guild.id} target=${user.id} reason=${reason}`,
    );
    await interaction.reply(
      v2Payload(
        `**${user.tag}** is now ${muted ? 'server-muted' : 'unmuted'} in voice. Reason: ${reason}`,
      ),
    );
  },
};

export default muteCommand;
