import { randomInt } from 'crypto';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import type { SlashCommandModule } from '@/bot/types';

const RACERS = ['🐢 Turtle', '🐇 Rabbit', '🦊 Fox', '🐎 Horse', '🦉 Owl'];

const raceCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('race')
    .setDescription('Bet on a racer and watch the simulated race.')
    .addStringOption((option) =>
      option
        .setName('racer')
        .setDescription('Who are you betting on?')
        .setRequired(true)
        .addChoices(...RACERS.map((racer) => ({ name: racer, value: racer }))),
    ),
  async execute(interaction) {
    const bet = interaction.options.getString('racer', true);
    const results = RACERS.map((racer) => ({ racer, time: randomInt(800, 1601) / 100 })).sort(
      (a, b) => a.time - b.time,
    );
    const winner = results[0] as { racer: string; time: number };
    const lines = results.map(
      (result, index) => `${index + 1}. ${result.racer} — ${result.time.toFixed(2)}s`,
    );
    const card = new V2CardBuilder()
      .setColor('Gold')
      .setTitle('🏁 Race results')
      .setDescription(lines.join('\n'))
      .addFields({
        name: 'Your bet',
        value:
          winner.racer === bet
            ? `🎉 You bet on ${bet} and won!`
            : `You bet on ${bet}. ${winner.racer} took the win this time.`,
      })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default raceCommand;
