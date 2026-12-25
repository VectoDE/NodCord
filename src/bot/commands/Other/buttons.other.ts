import { ActionRowBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

const buttonsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('buttons')
    .setDescription('Preview the different button styles.'),
  async execute(interaction) {
    const previewCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription('Here are some example buttons you can use in your own commands:');

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('buttons.primary')
        .setLabel('Primary')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('buttons.secondary')
        .setLabel('Secondary')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setLabel('Link').setStyle(ButtonStyle.Link).setURL('https://youtube.com'),
      new ButtonBuilder()
        .setCustomId('buttons.danger')
        .setLabel('Danger')
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId('buttons.disabled')
        .setLabel('Disabled')
        .setStyle(ButtonStyle.Success)
        .setDisabled(true),
    );

    await interaction.reply(v2Payload(previewCard, { actionRows: [row] }));
  },
};

export default buttonsCommand;
