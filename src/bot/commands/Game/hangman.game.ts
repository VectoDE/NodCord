import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import {
  endHangman,
  getHangman,
  hangmanDisplay,
  hangmanGuess,
  startHangman,
} from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('hangman')
    .setDescription('Guess the hidden word letter by letter.')
    .addSubcommand((sub) => sub.setName('start').setDescription('Start a new word.'))
    .addSubcommand((sub) =>
      sub
        .setName('guess')
        .setDescription('Guess one letter.')
        .addStringOption((option) =>
          option
            .setName('letter')
            .setDescription('A single letter.')
            .setRequired(true)
            .setMinLength(1)
            .setMaxLength(1),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const t = translatorForInteraction(interaction);
    if (interaction.options.getSubcommand() === 'start') {
      const game = startHangman(interaction.channelId);
      await interaction.reply(
        v2Payload(
          t('bot.hangman.start', { count: game.word.length, display: hangmanDisplay(game) }),
        ),
      );
      return;
    }
    const game = getHangman(interaction.channelId);
    if (!game) {
      await interaction.reply(v2Payload(t('bot.hangman.none'), { ephemeral: true }));
      return;
    }
    const letter = interaction.options.getString('letter', true).toLowerCase();
    if (!/^[a-z]$/.test(letter)) {
      await interaction.reply(v2Payload(t('bot.hangman.invalidLetter'), { ephemeral: true }));
      return;
    }
    const result = hangmanGuess(game, letter);
    if (result === 'repeat') {
      await interaction.reply(
        v2Payload(t('bot.hangman.repeat', { letter, display: hangmanDisplay(game) }), {
          ephemeral: true,
        }),
      );
      return;
    }
    if (result === 'won' || result === 'lost') {
      endHangman(interaction.channelId);
      await interaction.reply(
        v2Payload(
          result === 'won'
            ? t('bot.hangman.won', { user: String(interaction.user), word: game.word })
            : t('bot.hangman.lost', { word: game.word }),
        ),
      );
      return;
    }
    await interaction.reply(
      v2Payload(
        t('bot.hangman.status', {
          result: t(result === 'hit' ? 'bot.hangman.hit' : 'bot.hangman.miss'),
          display: hangmanDisplay(game),
          misses: game.misses,
          guessed: game.guessed.join(', '),
        }),
      ),
    );
  },
};

export default command;
