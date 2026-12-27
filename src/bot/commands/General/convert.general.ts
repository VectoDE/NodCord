import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { convertUnit, type ConvertUnit } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const UNITS: Array<{ name: string; value: ConvertUnit }> = [
  { name: 'Meters (m)', value: 'm' },
  { name: 'Kilometers (km)', value: 'km' },
  { name: 'Centimeters (cm)', value: 'cm' },
  { name: 'Miles (mi)', value: 'mi' },
  { name: 'Feet (ft)', value: 'ft' },
  { name: 'Inches (in)', value: 'in' },
  { name: 'Kilograms (kg)', value: 'kg' },
  { name: 'Grams (g)', value: 'g' },
  { name: 'Pounds (lb)', value: 'lb' },
  { name: 'Ounces (oz)', value: 'oz' },
  { name: 'Celsius (°C)', value: 'c' },
  { name: 'Fahrenheit (°F)', value: 'f' },
  { name: 'Kelvin (K)', value: 'k' },
];

const convertCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('convert')
    .setDescription('Convert length, mass or temperature units.')
    .addNumberOption((option) =>
      option.setName('value').setDescription('The value to convert.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('from')
        .setDescription('Unit to convert from.')
        .setRequired(true)
        .addChoices(...UNITS),
    )
    .addStringOption((option) =>
      option
        .setName('to')
        .setDescription('Unit to convert to.')
        .setRequired(true)
        .addChoices(...UNITS),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const value = interaction.options.getNumber('value', true);
    const from = interaction.options.getString('from', true) as ConvertUnit;
    const to = interaction.options.getString('to', true) as ConvertUnit;
    let result: number;
    try {
      result = convertUnit(value, from, to);
    } catch (error) {
      await interaction.reply(
        v2Payload(error instanceof Error ? error.message : t('bot.convert.failed'), {
          ephemeral: true,
        }),
      );
      return;
    }
    const rounded = Math.round(result * 1e6) / 1e6;
    await interaction.reply(v2Payload(`**${value} ${from}** = **${rounded} ${to}**`));
  },
};

export default convertCommand;
