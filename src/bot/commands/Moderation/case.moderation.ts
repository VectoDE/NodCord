import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ModerateMembers,
        t('bot.case.action'),
      ))
    ) {
      return;
    }
    const id = interaction.options.getString('id', true).trim();
    const warning = await prisma.warn.findFirst({
      where: { id, guildId: interaction.guild.id },
    });
    if (!warning) {
      await interaction.reply(
        v2Payload(t('bot.case.notFound'), { ephemeral: true }),
      );
      return;
    }
    const card = new V2CardBuilder()
      .setColor('Orange')
      .setTitle(t('bot.case.title'))
      .addFields(
        { name: t('bot.case.caseId'), value: `\`${warning.id}\`` },
        { name: t('bot.case.member'), value: `<@${warning.userId}>`, inline: true },
        {
          name: t('bot.case.moderator'),
          value: warning.moderatorId ? `<@${warning.moderatorId}>` : t('bot.common.unknown'),
          inline: true,
        },
        { name: t('bot.case.reason'), value: warning.reason.slice(0, 1024) },
        {
          name: t('bot.common.created'),
          value: `<t:${Math.floor(warning.createdAt.getTime() / 1000)}:F>`,
          inline: true,
        },
        { name: t('bot.case.appealStatus'), value: warning.appealStatus, inline: true },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default caseCommand;
