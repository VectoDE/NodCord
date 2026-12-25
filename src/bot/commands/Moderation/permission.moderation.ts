import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const permissionCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('permission')
    .setDescription('Show the server permissions of a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member.').setRequired(true),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ModerateMembers,
        'inspect member permissions',
      ))
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply({
        content: 'I could not find that member in this server.',
        ephemeral: true,
      });
      return;
    }
    const names = member.permissions.toArray();
    const embed = new EmbedBuilder()
      .setColor('Blurple')
      .setTitle(`🔐 Permissions of ${user.tag}`)
      .setDescription(
        names.length > 0
          ? names
              .map((name) => `• ${name}`)
              .join('\n')
              .slice(0, 4000)
          : 'None',
      )
      .addFields({
        name: 'Administrator',
        value: member.permissions.has(PermissionFlagsBits.Administrator) ? 'Yes ⚠️' : 'No',
        inline: true,
      })
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default permissionCommand;
