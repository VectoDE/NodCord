import {
  ActionRowBuilder,
  ModalBuilder,
  PermissionsBitField,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const cardBuilderCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('card-builder')
    .setDescription('Open a modal that collects information to build a custom card.')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild()) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    const modal = new ModalBuilder()
      .setTitle(t('bot.cardBuilder.title'))
      .setCustomId('card-builder.modal');

    const titleInput = new TextInputBuilder()
      .setCustomId('title')
      .setLabel(t('bot.cardBuilder.fieldTitle'))
      .setPlaceholder(t('bot.cardBuilder.titlePlaceholder'))
      .setRequired(true)
      .setStyle(TextInputStyle.Short);

    const descriptionInput = new TextInputBuilder()
      .setCustomId('description')
      .setLabel(t('bot.cardBuilder.fieldDescription'))
      .setPlaceholder(t('bot.cardBuilder.descriptionPlaceholder'))
      .setRequired(true)
      .setStyle(TextInputStyle.Paragraph);

    const colorInput = new TextInputBuilder()
      .setCustomId('color')
      .setLabel(t('bot.cardBuilder.fieldColour'))
      .setPlaceholder(t('bot.cardBuilder.colourPlaceholder'))
      .setRequired(true)
      .setStyle(TextInputStyle.Short);

    const imageInput = new TextInputBuilder()
      .setCustomId('image')
      .setLabel(t('bot.cardBuilder.fieldImage'))
      .setPlaceholder('https://example.com/image.png')
      .setRequired(false)
      .setStyle(TextInputStyle.Short);

    const thumbnailInput = new TextInputBuilder()
      .setCustomId('thumbnail')
      .setLabel(t('bot.cardBuilder.fieldThumbnail'))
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
