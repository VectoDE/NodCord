import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { fetchDefinition } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/** English dictionary lookup via dictionaryapi.dev (no API key). */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('define')
    .setDescription('Look up an English word in the dictionary.')
    .addStringOption((option) =>
      option.setName('word').setDescription('Word to define.').setRequired(true).setMaxLength(50),
    ),
  async execute(interaction) {
    const word = interaction.options.getString('word', true).trim();
    await interaction.deferReply();
    const definition = await fetchDefinition(word).catch(() => null);
    if (!definition) {
      await interaction.editReply(`📖 No definition found for **${word}**.`);
      return;
    }
    const embed = new EmbedBuilder()
      .setColor('Blurple')
      .setTitle(`📖 ${definition.word}${definition.phonetic ? ` ${definition.phonetic}` : ''}`)
      .setDescription(
        definition.meanings
          .map((meaning) => `*${meaning.partOfSpeech}* — ${meaning.definition}`)
          .join('\n\n'),
      )
      .setFooter({ text: 'Source: dictionaryapi.dev' })
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
