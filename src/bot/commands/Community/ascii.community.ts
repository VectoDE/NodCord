import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { toFullWidth } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const asciiCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ascii')
    .setDescription('Turn text into a wide banner.')
    .addStringOption((option) =>
      option
        .setName('text')
        .setDescription('Text to render (max 40 characters).')
        .setRequired(true)
        .setMaxLength(40),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const text = interaction.options.getString('text', true).trim();
    if (!text) {
      await interaction.reply(v2Payload(t('bot.ascii.empty'), { ephemeral: true }));
      return;
    }
    const banner = toFullWidth(text.toUpperCase());
    const border = '═'.repeat(Math.min(60, banner.length + 2));
    await interaction.reply(v2Payload(`\`\`\`\n${border}\n ${banner}\n${border}\n\`\`\``));
  },
};

export default asciiCommand;
