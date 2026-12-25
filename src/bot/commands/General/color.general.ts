import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { parseColor } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const colorCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('color')
    .setDescription('Show a colour in hex, RGB and HSL.')
    .addStringOption((option) =>
      option
        .setName('value')
        .setDescription('Hex like #5865f2 or rgb(88, 101, 242).')
        .setRequired(true)
        .setMaxLength(32),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const value = interaction.options.getString('value', true);
    let color;
    try {
      color = parseColor(value);
    } catch (error) {
      await interaction.reply(
        v2Payload(error instanceof Error ? error.message : t('bot.color.invalid'), {
          ephemeral: true,
        }),
      );
      return;
    }
    const card = new V2CardBuilder()
      .setColor(color.int)
      .setTitle(color.hex)
      .addFields(
        { name: 'Hex', value: color.hex, inline: true },
        { name: 'RGB', value: `rgb(${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b})`, inline: true },
        {
          name: 'HSL',
          value: `hsl(${color.hsl.h}, ${color.hsl.s}%, ${color.hsl.l}%)`,
          inline: true,
        },
        { name: t('bot.color.decimal'), value: String(color.int), inline: true },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default colorCommand;
