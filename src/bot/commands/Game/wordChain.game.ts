import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { wordChainReply } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    const word = interaction.options.getString('word', true).trim().toLowerCase();
    const result = wordChainReply(word);
    if (!result) {
      await interaction.reply(v2Payload(t('bot.wordChain.invalid'), { ephemeral: true }));
      return;
    }
    await interaction.reply(
      v2Payload(
        t('bot.wordChain.result', {
          user: String(interaction.user),
          word,
          reply: result.reply,
          letter: result.nextLetter.toUpperCase(),
        }),
      ),
    );
  },
};

export default wordChainCommand;
