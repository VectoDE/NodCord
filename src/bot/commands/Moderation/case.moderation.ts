import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import prisma from '@/services/prisma.service';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * A case is a stored warning (see /warn and /history). This command looks one
 * case up by its ID inside the current server.
 */
const caseCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('case')
    .setDescription('Look up a moderation case (warning) by its ID.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addStringOption((option) =>
      option.setName('id').setDescription('The case ID from /history.').setRequired(true),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ModerateMembers,
        'view moderation cases',
      ))
    ) {
      return;
    }
    const id = interaction.options.getString('id', true).trim();
    const warning = await prisma.warn.findFirst({
      where: { id, guildId: interaction.guild.id },
    });
    if (!warning) {
      await interaction.reply({
        content: 'No case with that ID exists in this server.',
        ephemeral: true,
      });
      return;
    }
    const embed = new EmbedBuilder()
      .setColor('Orange')
      .setTitle('🗂️ Moderation case')
      .addFields(
        { name: 'Case ID', value: `\`${warning.id}\`` },
        { name: 'Member', value: `<@${warning.userId}>`, inline: true },
        {
          name: 'Moderator',
          value: warning.moderatorId ? `<@${warning.moderatorId}>` : 'Unknown',
          inline: true,
        },
        { name: 'Reason', value: warning.reason.slice(0, 1024) },
        {
          name: 'Created',
          value: `<t:${Math.floor(warning.createdAt.getTime() / 1000)}:F>`,
          inline: true,
        },
        { name: 'Appeal status', value: warning.appealStatus, inline: true },
      )
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default caseCommand;
