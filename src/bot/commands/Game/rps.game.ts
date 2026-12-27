import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom, rpsOutcome, type RpsChoice } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const CHOICE_KEYS: Record<RpsChoice, MessageKey> = {
  rock: 'bot.rps.rock',
  paper: 'bot.rps.paper',
  scissors: 'bot.rps.scissors',
};

const rpsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('rps')
    .setDescription('Play rock, paper, scissors against the bot.')
    .addStringOption((option) =>
      option
        .setName('choice')
        .setDescription('Your choice.')
        .setRequired(true)
        .addChoices(
          { name: 'Rock', value: 'rock' },
          { name: 'Paper', value: 'paper' },
          { name: 'Scissors', value: 'scissors' },
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const player = interaction.options.getString('choice', true) as RpsChoice;
    const bot = pickRandom(['rock', 'paper', 'scissors'] as const);
    const outcome = rpsOutcome(player, bot);
    const verdict =
      outcome === 'win'
        ? t('bot.rps.win')
        : outcome === 'lose'
          ? t('bot.rps.lose')
          : t('bot.rps.draw');
    await interaction.reply(
      v2Payload(
        t('bot.rps.result', {
          user: String(interaction.user),
          player: t(CHOICE_KEYS[player]),
          bot: t(CHOICE_KEYS[bot]),
          verdict,
        }),
      ),
    );
  },
};

export default rpsCommand;
