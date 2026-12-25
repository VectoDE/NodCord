import { randomInt } from 'crypto';

import { v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import type { SlashCommandModule } from '@/bot/types';

const guessNumberCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('guess-number')
    .setDescription('Guess the number the bot is thinking of (1-100).')
    .addIntegerOption((option) =>
      option
        .setName('guess')
        .setDescription('Your guess between 1 and 100.')
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true),
    ),
  async execute(interaction) {
    const guess = interaction.options.getInteger('guess', true);
    const secret = randomInt(1, 101);
    if (guess === secret) {
      await interaction.reply(
        v2Payload(`🎯 ${interaction.user} guessed **${guess}** — exactly right!`),
      );
      return;
    }
    const hint = guess < secret ? 'higher' : 'lower';
    const distance = Math.abs(secret - guess);
    const warmth =
      distance <= 5 ? '🔥 Very close!' : distance <= 15 ? '🌤️ Getting warm.' : '🧊 Cold.';
    await interaction.reply(
      v2Payload(
        `${interaction.user} guessed **${guess}**. The number was **${secret}** — go ${hint} next time. ${warmth}`,
      ),
    );
  },
};

export default guessNumberCommand;
