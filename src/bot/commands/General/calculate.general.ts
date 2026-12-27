import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { evaluateExpression } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    const expression = interaction.options.getString('expression', true);
    let result: number;
    try {
      result = evaluateExpression(expression);
    } catch (error) {
      await interaction.reply(
        v2Payload(
          t('bot.calculate.failed', {
            message: error instanceof Error ? error.message : t('bot.calculate.invalidExpression'),
          }),
          { ephemeral: true },
        ),
      );
      return;
    }
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.calculate.title'))
      .addFields(
        { name: t('bot.calculate.expression'), value: `\`${expression}\`` },
        { name: t('bot.calculate.result'), value: `**${result}**` },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default calculateCommand;
