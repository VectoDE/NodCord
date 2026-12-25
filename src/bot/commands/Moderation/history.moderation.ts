import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const historyCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('history')
    .setDescription('Show the warning history of a member in this server.')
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
        'view moderation history',
      ))
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const warnings = await prisma.warn.findMany({
      where: { guildId: interaction.guild.id, userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const lines = warnings.map((warning: { createdAt: Date; reason: string; id: string }) => {
      const when = Math.floor(warning.createdAt.getTime() / 1000);
      return `• <t:${when}:d> — ${warning.reason.slice(0, 200)} (\`${warning.id}\`)`;
    });
    const card = new V2CardBuilder()
      .setColor('Orange')
      .setTitle(`⚠️ Warning history of ${user.tag}`)
      .setDescription(
        lines.length > 0 ? lines.join('\n') : 'This member has no warnings in this server.',
      )
      .setFooter({ text: `Showing ${warnings.length} most recent warning(s)` })
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default historyCommand;
