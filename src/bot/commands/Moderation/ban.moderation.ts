import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { GuildMember, User } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const banCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to ban.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Provide the reason for this ban.')
        .setRequired(false),
    ),
  async execute(interaction) {
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.BanMembers)) {
      await interaction.reply(
        v2Payload('You do not have permission to ban members.', { ephemeral: true }),
      );
      return;
    }

    const targetUser: User = interaction.options.getUser('user', true);

    if (targetUser.id === interaction.user.id) {
      await interaction.reply(v2Payload('You cannot ban yourself.', { ephemeral: true }));
      return;
    }

    if (targetUser.id === interaction.client.user?.id) {
      await interaction.reply(v2Payload('I cannot ban myself.', { ephemeral: true }));
      return;
    }

    const reason = interaction.options.getString('reason')?.trim() || 'No reason provided.';

    let targetMember: GuildMember | null = null;
    try {
      targetMember = await interaction.guild.members.fetch(targetUser.id);
    } catch {
      targetMember = null;
    }

    if (targetMember && !targetMember.bannable) {
      await interaction.reply(
        v2Payload('I cannot ban that member due to role hierarchy.', { ephemeral: true }),
      );
      return;
    }

    const dmCard = new V2CardBuilder()
      .setColor('Red')
      .setDescription(`You have been banned from **${interaction.guild.name}**.\nReason: ${reason}`)
      .setTimestamp();

    await targetUser.send(v2Payload(dmCard)).catch(() => undefined);

    try {
      await interaction.guild.bans.create(targetUser.id, { reason });
    } catch (error) {
      await interaction.reply(
        v2Payload(
          'I was unable to ban that member. Please check my permissions and role hierarchy.',
          { ephemeral: true },
        ),
      );
      return;
    }

    const resultCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(`Successfully banned **${targetUser.tag}**.`)
      .addFields({ name: 'Reason', value: reason })
      .setTimestamp();

    await interaction.reply(v2Payload(resultCard));
  },
};

export default banCommand;
