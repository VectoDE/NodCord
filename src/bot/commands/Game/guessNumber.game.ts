import { randomInt } from 'crypto';

import { v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    const guess = interaction.options.getInteger('guess', true);
    const secret = randomInt(1, 101);
    if (guess === secret) {
      await interaction.reply(
        v2Payload(t('bot.guessNumber.exact', { user: String(interaction.user), guess })),
      );
      return;
    }
    const hint = guess < secret ? t('bot.guessNumber.higher') : t('bot.guessNumber.lower');
    const distance = Math.abs(secret - guess);
    const warmth =
      distance <= 5
        ? t('bot.guessNumber.veryClose')
        : distance <= 15
          ? t('bot.guessNumber.warm')
          : t('bot.guessNumber.cold');
    await interaction.reply(
      v2Payload(
        t('bot.guessNumber.result', {
          user: String(interaction.user),
          guess,
          secret,
          hint,
          warmth,
        }),
      ),
    );
  },
};

export default guessNumberCommand;
