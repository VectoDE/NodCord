import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const QUESTIONS: Array<{ question: string; answer: string }> = [
  { question: 'Which planet is known as the Red Planet?', answer: 'Mars' },
  { question: 'What is the chemical symbol for gold?', answer: 'Au' },
  { question: 'How many sides does a hexagon have?', answer: 'Six' },
  { question: 'Which ocean is the largest on Earth?', answer: 'The Pacific Ocean' },
  { question: 'In computing, what does "CPU" stand for?', answer: 'Central Processing Unit' },
  {
    question: 'Which animal is known as the largest land mammal?',
    answer: 'The African elephant',
  },
  { question: 'What is the capital city of Japan?', answer: 'Tokyo' },
  { question: 'How many minutes are there in a full week?', answer: '10,080' },
];

const triviaCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('trivia')
    .setDescription('Answer a trivia question. The solution is hidden as a spoiler.'),
  async execute(interaction) {
    const entry = pickRandom(QUESTIONS);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('🧠 Trivia')
      .setDescription(`${entry.question}\n\nAnswer: ||${entry.answer}||`)
      .setFooter({ text: 'Discuss in chat before revealing the spoiler.' })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default triviaCommand;
