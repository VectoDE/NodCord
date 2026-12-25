import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { GuildMember, User } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const kickCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to kick.').setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for the kick.').setRequired(false),
    ),
  async execute(interaction) {
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.KickMembers)) {
      await interaction.reply(
        v2Payload('You do not have permission to kick members.', { ephemeral: true }),
      );
      return;
    }

    const targetUser: User = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason')?.trim() || 'No reason provided.';

    if (targetUser.id === interaction.user.id) {
      await interaction.reply(v2Payload('You cannot kick yourself.', { ephemeral: true }));
      return;
    }

    let targetMember: GuildMember;
    try {
      targetMember = await interaction.guild.members.fetch(targetUser.id);
    } catch {
      await interaction.reply(
        v2Payload('That user is not currently in this server.', { ephemeral: true }),
      );
      return;
    }

    if (!targetMember.kickable) {
      await interaction.reply(
        v2Payload('I cannot kick that member due to role hierarchy.', { ephemeral: true }),
      );
      return;
    }

    const dmCard = new V2CardBuilder()
      .setColor('Red')
      .setDescription(`You have been kicked from **${interaction.guild.name}**.\nReason: ${reason}`)
      .setTimestamp();

    await targetMember.send(v2Payload(dmCard)).catch(() => undefined);

    try {
      await targetMember.kick(reason);
    } catch {
      await interaction.reply(v2Payload('I was unable to kick that member.', { ephemeral: true }));
      return;
    }

    const resultCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(`Successfully kicked **${targetUser.tag}**.`)
      .addFields({ name: 'Reason', value: reason })
      .setTimestamp();

    await interaction.reply(v2Payload(resultCard));
  },
};

export default kickCommand;
