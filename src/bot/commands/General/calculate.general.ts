import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { evaluateExpression } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const calculateCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('calculate')
    .setDescription('Evaluate an arithmetic expression, e.g. (2 + 3) * 4 ^ 2.')
    .addStringOption((option) =>
      option
        .setName('expression')
        .setDescription('Numbers with + - * / % ^ and parentheses.')
        .setRequired(true)
        .setMaxLength(200),
    ),
  async execute(interaction) {
    const expression = interaction.options.getString('expression', true);
    let result: number;
    try {
      result = evaluateExpression(expression);
    } catch (error) {
      await interaction.reply({
        content: `Could not calculate that: ${error instanceof Error ? error.message : 'invalid expression'}`,
        ephemeral: true,
      });
      return;
    }
    const embed = new EmbedBuilder()
      .setColor('Blurple')
      .setTitle('Calculator')
      .addFields(
        { name: 'Expression', value: `\`${expression}\`` },
        { name: 'Result', value: `**${result}**` },
      )
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export default calculateCommand;
