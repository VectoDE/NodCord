import { randomInt, randomUUID } from 'crypto';

import { v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import { generatePassword } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const generatorCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('generator')
    .setDescription('Generate a password, UUID or random number. Results are private.')
    .addSubcommand((sub) =>
      sub
        .setName('password')
        .setDescription('Generate a random password (only visible to you).')
        .addIntegerOption((option) =>
          option
            .setName('length')
            .setDescription('Length between 8 and 128. Defaults to 20.')
            .setMinValue(8)
            .setMaxValue(128)
            .setRequired(false),
        ),
    )
    .addSubcommand((sub) => sub.setName('uuid').setDescription('Generate a random UUID v4.'))
    .addSubcommand((sub) =>
      sub
        .setName('number')
        .setDescription('Generate a random integer in a range.')
        .addIntegerOption((option) =>
          option.setName('min').setDescription('Minimum (inclusive).').setRequired(true),
        )
        .addIntegerOption((option) =>
          option.setName('max').setDescription('Maximum (inclusive).').setRequired(true),
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'password') {
      const length = interaction.options.getInteger('length') ?? 20;
      await interaction.reply(
        v2Payload(t('bot.generator.password', { password: generatePassword(length) }), {
          ephemeral: true,
        }),
      );
      return;
    }
    if (subcommand === 'uuid') {
      await interaction.reply(v2Payload(`\`${randomUUID()}\``, { ephemeral: true }));
      return;
    }
    const min = interaction.options.getInteger('min', true);
    const max = interaction.options.getInteger('max', true);
    if (max < min || max - min > 1_000_000_000) {
      await interaction.reply(
        v2Payload(t('bot.generator.range'), {
          ephemeral: true,
        }),
      );
      return;
    }
    await interaction.reply(
      v2Payload(t('bot.generator.between', { value: randomInt(min, max + 1), min, max })),
    );
  },
};

export default generatorCommand;
