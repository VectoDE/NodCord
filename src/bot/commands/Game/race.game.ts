import { randomInt } from 'crypto';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const RACERS = ['Turtle', 'Rabbit', 'Fox', 'Horse', 'Owl'] as const;
type Racer = (typeof RACERS)[number];

const RACER_KEYS: Record<Racer, MessageKey> = {
  Turtle: 'bot.race.turtle',
  Rabbit: 'bot.race.rabbit',
  Fox: 'bot.race.fox',
  Horse: 'bot.race.horse',
  Owl: 'bot.race.owl',
};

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
    const t = translatorForInteraction(interaction);
    const bet = interaction.options.getString('racer', true) as Racer;
    const results = RACERS.map((racer) => ({ racer, time: randomInt(800, 1601) / 100 })).sort(
      (a, b) => a.time - b.time,
    );
    const winner = results[0] as { racer: Racer; time: number };
    const lines = results.map(
      (result, index) =>
        `${index + 1}. ${t(RACER_KEYS[result.racer])} — ${result.time.toFixed(2)}s`,
    );
    const card = new V2CardBuilder()
      .setColor('Gold')
      .setTitle(t('bot.race.title'))
      .setDescription(lines.join('\n'))
      .addFields({
        name: t('bot.race.yourBet'),
        value:
          winner.racer === bet
            ? t('bot.race.won', { bet: t(RACER_KEYS[bet]) })
            : t('bot.race.lost', { bet: t(RACER_KEYS[bet]), winner: t(RACER_KEYS[winner.racer]) }),
      })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default raceCommand;
