import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';

import type { Role } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const joinRoleCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('joinrole')
    .setDescription('Configure the automatic role assigned to new members.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption((option) =>
      option
        .setName('role')
        .setDescription('Role to assign when a member joins.')
        .setRequired(true),
    ),
  async execute(interaction) {
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) {
      await interaction.reply(
        v2Payload('You do not have permission to manage roles.', { ephemeral: true }),
      );
      return;
    }

    const role = interaction.options.getRole('role', true) as Role;

    if (role.managed) {
      await interaction.reply(
        v2Payload('Managed roles cannot be assigned to new members.', { ephemeral: true }),
      );
      return;
    }

    if (
      interaction.guild.members.me &&
      role.position >= interaction.guild.members.me.roles.highest.position
    ) {
      await interaction.reply(
        v2Payload('That role is higher than my highest role. Please pick a lower role.', {
          ephemeral: true,
        }),
      );
      return;
    }

    await prisma.joinRole.upsert({
      where: { guild_roleId: { guild: interaction.guild.id, roleId: role.id } },
      update: {
        roleName: role.name,
        isActive: true,
      },
      create: {
        guild: interaction.guild.id,
        roleId: role.id,
        roleName: role.name,
        isActive: true,
        metadata: {},
      },
    });

    // Disable any previous join roles that no longer match the selected role
    await prisma.joinRole.updateMany({
      where: {
        guild: interaction.guild.id,
        roleId: { not: role.id },
        isActive: true,
      },
      data: { isActive: false },
    });

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(`${role} will now be assigned automatically to new members.`)
      .setTimestamp();

    await interaction.reply(v2Payload(card));
  },
};

export default joinRoleCommand;
