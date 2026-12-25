import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom, rpsOutcome, type RpsChoice } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const EMOJI: Record<RpsChoice, string> = { rock: '🪨', paper: '📄', scissors: '✂️' };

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
          { name: 'Rock 🪨', value: 'rock' },
          { name: 'Paper 📄', value: 'paper' },
          { name: 'Scissors ✂️', value: 'scissors' },
        ),
    ),
  async execute(interaction) {
    const player = interaction.options.getString('choice', true) as RpsChoice;
    const bot = pickRandom(['rock', 'paper', 'scissors'] as const);
    const outcome = rpsOutcome(player, bot);
    const verdict =
      outcome === 'win' ? '🎉 You win!' : outcome === 'lose' ? '🤖 The bot wins!' : '🤝 Draw!';
    await interaction.reply(
      v2Payload(
        `${interaction.user} chose ${EMOJI[player]} **${player}**, the bot chose ${EMOJI[bot]} **${bot}**. ${verdict}`,
      ),
    );
  },
};

export default rpsCommand;
