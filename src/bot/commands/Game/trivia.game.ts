import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const QUESTIONS: Array<{ question: MessageKey; answer: MessageKey }> = [
  { question: 'bot.trivia.q1', answer: 'bot.trivia.a1' },
  { question: 'bot.trivia.q2', answer: 'bot.trivia.a2' },
  { question: 'bot.trivia.q3', answer: 'bot.trivia.a3' },
  { question: 'bot.trivia.q4', answer: 'bot.trivia.a4' },
  { question: 'bot.trivia.q5', answer: 'bot.trivia.a5' },
  { question: 'bot.trivia.q6', answer: 'bot.trivia.a6' },
  { question: 'bot.trivia.q7', answer: 'bot.trivia.a7' },
  { question: 'bot.trivia.q8', answer: 'bot.trivia.a8' },
];

const triviaCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('trivia')
    .setDescription('Answer a trivia question. The solution is hidden as a spoiler.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const entry = pickRandom(QUESTIONS);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.trivia.title'))
      .setDescription(
        `${t(entry.question)}\n\n${t('bot.trivia.answer', { answer: t(entry.answer) })}`,
      )
      .setFooter({ text: t('bot.trivia.footer') })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default triviaCommand;
