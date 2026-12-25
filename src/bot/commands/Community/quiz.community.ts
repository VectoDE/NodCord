import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom, requireGuild } from '@/bot/services/commandToolkit.service';
import { QUIZ_QUESTIONS, endQuiz, getQuiz, startQuiz } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('quiz')
    .setDescription('Answer a quiz question in this channel.')
    .addSubcommand((sub) => sub.setName('start').setDescription('Ask a new question.'))
    .addSubcommand((sub) =>
      sub
        .setName('answer')
        .setDescription('Answer the current question (1-4).')
        .addIntegerOption((option) =>
          option
            .setName('option')
            .setDescription('Option number.')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(4),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    if (interaction.options.getSubcommand() === 'start') {
      const question = pickRandom(QUIZ_QUESTIONS);
      startQuiz(interaction.channelId, question);
      await interaction.reply(
        v2Payload(
          `❓ **${question.question}**\n${question.options.map((option, i) => `${i + 1}. ${option}`).join('\n')}\nAnswer with \`/quiz answer\`.`,
        ),
      );
      return;
    }
    const question = getQuiz(interaction.channelId);
    if (!question) {
      await interaction.reply(
        v2Payload('No quiz is running here. Start one with `/quiz start`.', { ephemeral: true }),
      );
      return;
    }
    const choice = interaction.options.getInteger('option', true) - 1;
    endQuiz(interaction.channelId);
    await interaction.reply(
      v2Payload(
        choice === question.answerIndex
          ? `✅ Correct, ${interaction.user}! The answer was **${question.options[question.answerIndex]}**.`
          : `❌ Not quite, ${interaction.user}. The correct answer was **${question.options[question.answerIndex]}**.`,
      ),
    );
  },
};

export default command;
