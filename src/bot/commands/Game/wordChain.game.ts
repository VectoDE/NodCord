import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { wordChainReply } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const wordChainCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('word-chain')
    .setDescription('Play word chain: the bot answers with a word starting with your last letter.')
    .addStringOption((option) =>
      option
        .setName('word')
        .setDescription('Your word (letters only, 2-30 characters).')
        .setRequired(true)
        .setMaxLength(30),
    ),
  async execute(interaction) {
    const word = interaction.options.getString('word', true).trim().toLowerCase();
    const result = wordChainReply(word);
    if (!result) {
      await interaction.reply(
        v2Payload('Please use a single word with letters only (2-30 characters).', {
          ephemeral: true,
        }),
      );
      return;
    }
    await interaction.reply(
      v2Payload(
        `🔗 ${interaction.user}: **${word}** → bot: **${result.reply}**\n` +
          `Your next word must start with **${result.nextLetter.toUpperCase()}**.`,
      ),
    );
  },
};

export default wordChainCommand;
