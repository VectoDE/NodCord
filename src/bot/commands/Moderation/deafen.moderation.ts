import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const deafenCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('deafen')
    .setDescription('Server-deafen or undeafen a member in voice channels.')
    .setDefaultMemberPermissions(PermissionFlagsBits.DeafenMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member.').setRequired(true),
    )
    .addBooleanOption((option) =>
      option
        .setName('deafened')
        .setDescription('True to deafen, false to undeafen. Defaults to true.')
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
    if (
      !(await requirePermission(interaction, PermissionFlagsBits.DeafenMembers, 'deafen members'))
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const deafened = interaction.options.getBoolean('deafened') ?? true;
    const reason = interaction.options.getString('reason')?.trim() || 'No reason provided.';
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload('I could not find that member in this server.', { ephemeral: true }),
      );
      return;
    }
    if (!member.voice.channel) {
      await interaction.reply(
        v2Payload('That member is not connected to a voice channel.', { ephemeral: true }),
      );
      return;
    }
    try {
      await member.voice.setDeaf(deafened, reason);
    } catch {
      await interaction.reply(
        v2Payload('I was unable to change that voice deafen.', { ephemeral: true }),
      );
      return;
    }
    await interaction.reply(
      v2Payload(
        `${deafened ? '🙉' : '👂'} **${user.tag}** is now ${deafened ? 'server-deafened' : 'undeafened'} in voice. Reason: ${reason}`,
      ),
    );
  },
};

export default deafenCommand;
