import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload } from '@/bot/components/v2';

import { fetchDefinition } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    const word = interaction.options.getString('word', true).trim();
    await interaction.deferReply();
    const definition = await fetchDefinition(word).catch(() => null);
    if (!definition) {
      await interaction.editReply(v2EditPayload(t('bot.define.notFound', { word })));
      return;
    }
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(`${definition.word}${definition.phonetic ? ` ${definition.phonetic}` : ''}`)
      .setDescription(
        definition.meanings
          .map((meaning) => `*${meaning.partOfSpeech}* — ${meaning.definition}`)
          .join('\n\n'),
      )
      .setFooter({ text: t('bot.define.source') })
      .setTimestamp();
    await interaction.editReply(v2EditPayload(card));
  },
};

export default command;
