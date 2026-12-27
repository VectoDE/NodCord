import { ActionRowBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const buttonsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('buttons')
    .setDescription('Preview the different button styles.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const previewCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(t('bot.buttons.intro'));

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('buttons.primary')
        .setLabel(t('bot.buttons.primary'))
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('buttons.secondary')
        .setLabel(t('bot.buttons.secondary'))
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setLabel(t('bot.buttons.link'))
        .setStyle(ButtonStyle.Link)
        .setURL('https://youtube.com'),
      new ButtonBuilder()
        .setCustomId('buttons.danger')
        .setLabel(t('bot.buttons.danger'))
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId('buttons.disabled')
        .setLabel(t('bot.buttons.disabled'))
        .setStyle(ButtonStyle.Success)
        .setDisabled(true),
    );

    await interaction.reply(v2Payload(previewCard, { actionRows: [row] }));
  },
};

export default buttonsCommand;
