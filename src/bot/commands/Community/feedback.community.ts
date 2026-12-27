import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const feedbackCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('feedback')
    .setDescription('Send feedback about this server to the team.')
    .addStringOption((option) =>
      option.setName('text').setDescription('Your feedback.').setRequired(true).setMaxLength(2000),
    )
    .addStringOption((option) =>
      option
        .setName('category')
        .setDescription('Optional category.')
        .setRequired(false)
        .addChoices(
          { name: 'Suggestion', value: 'suggestion' },
          { name: 'Bug', value: 'bug' },
          { name: 'Praise', value: 'praise' },
          { name: 'Other', value: 'other' },
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const t = translatorForInteraction(interaction);
    const text = interaction.options.getString('text', true).trim();
    const category = interaction.options.getString('category');
    const feedback = await prisma.feedback.create({
      data: {
        userId: interaction.user.id,
        guildId: interaction.guild.id,
        feedbackText: text,
        ...(category ? { category } : {}),
        metadata: {},
      },
    });
    await interaction.reply(
      v2Payload(t('bot.feedback.recorded', { id: feedback.id }), {
        ephemeral: true,
      }),
    );
  },
};

export default feedbackCommand;
