import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ModerateMembers,
        t('bot.history.action'),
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
      .setTitle(t('bot.history.title', { user: user.tag }))
      .setDescription(
        lines.length > 0 ? lines.join('\n') : t('bot.history.empty'),
      )
      .setFooter({ text: t('bot.history.footer', { count: warnings.length }) })
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default historyCommand;
