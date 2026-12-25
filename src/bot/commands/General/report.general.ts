import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const reportCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('report')
    .setDescription('Report a member to the moderation team.')
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to report.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Why are you reporting this member?')
        .setRequired(true)
        .setMaxLength(1000),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true).trim();
    if (target.id === interaction.user.id) {
      await interaction.reply(v2Payload('You cannot report yourself.', { ephemeral: true }));
      return;
    }
    if (target.bot) {
      await interaction.reply(
        v2Payload('Bots cannot be reported with this command.', { ephemeral: true }),
      );
      return;
    }
    const report = await prisma.report.create({
      data: {
        userId: interaction.user.id,
        guildId: interaction.guild.id,
        reportedUserId: target.id,
        reason,
        metadata: {},
      },
    });
    await interaction.reply(
      v2Payload(
        `Thanks, your report about **${target.tag}** was recorded (ID: \`${report.id}\`). The moderation team will review it.`,
        { ephemeral: true },
      ),
    );
  },
};

export default reportCommand;
