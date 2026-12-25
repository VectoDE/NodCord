import {
  ActionRowBuilder,
  ModalBuilder,
  PermissionsBitField,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

const cardBuilderCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('card-builder')
    .setDescription('Open a modal that collects information to build a custom card.')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator),
  async execute(interaction) {
    if (!interaction.inGuild()) {
      await interaction.reply(
        v2Payload('You can only use this command inside a server.', { ephemeral: true }),
      );
      return;
    }

    const modal = new ModalBuilder().setTitle('Card Builder').setCustomId('card-builder.modal');

    const titleInput = new TextInputBuilder()
      .setCustomId('title')
      .setLabel('Title')
      .setPlaceholder('Enter the card title')
      .setRequired(true)
      .setStyle(TextInputStyle.Short);

    const descriptionInput = new TextInputBuilder()
      .setCustomId('description')
      .setLabel('Description')
      .setPlaceholder('Enter the card description')
      .setRequired(true)
      .setStyle(TextInputStyle.Paragraph);

    const colorInput = new TextInputBuilder()
      .setCustomId('color')
      .setLabel('Colour (hex)')
      .setPlaceholder('e.g. #00ffff')
      .setRequired(true)
      .setStyle(TextInputStyle.Short);

    const imageInput = new TextInputBuilder()
      .setCustomId('image')
      .setLabel('Image URL')
      .setPlaceholder('https://example.com/image.png')
      .setRequired(false)
      .setStyle(TextInputStyle.Short);

    const thumbnailInput = new TextInputBuilder()
      .setCustomId('thumbnail')
      .setLabel('Thumbnail URL')
      .setPlaceholder('https://example.com/thumbnail.png')
      .setRequired(false)
      .setStyle(TextInputStyle.Short);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(titleInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(descriptionInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(colorInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(imageInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(thumbnailInput),
    );

    await interaction.showModal(modal);
  },
};

export default cardBuilderCommand;
