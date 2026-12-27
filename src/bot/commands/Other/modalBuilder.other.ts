import {
  ActionRowBuilder,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { CARD_BUILDER_MODAL_ID } from '@/bot/events/modalSubmit.event';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Opens a modal form to build a card; the modalSubmit event renders the
 * result. Same form the card builder uses, available as its own command.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('modal-builder')
    .setDescription('Build a card through a modal form.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction))) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageMessages,
        t('bot.modalBuilder.action'),
      ))
    ) {
      return;
    }
    const modal = new ModalBuilder()
      .setCustomId(CARD_BUILDER_MODAL_ID)
      .setTitle(t('bot.modalBuilder.title'))
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('title')
            .setLabel(t('bot.cardBuilder.fieldTitle'))
            .setStyle(TextInputStyle.Short)
            .setMaxLength(256)
            .setRequired(true),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('description')
            .setLabel(t('bot.cardBuilder.fieldDescription'))
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(2000)
            .setRequired(true),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('color')
            .setLabel(t('bot.modalBuilder.fieldColour'))
            .setStyle(TextInputStyle.Short)
            .setValue('#5865f2')
            .setRequired(true),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('image')
            .setLabel(t('bot.modalBuilder.fieldImage'))
            .setStyle(TextInputStyle.Short)
            .setRequired(false),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('thumbnail')
            .setLabel(t('bot.modalBuilder.fieldThumbnail'))
            .setStyle(TextInputStyle.Short)
            .setRequired(false),
        ),
      );
    await interaction.showModal(modal);
  },
};

export default command;
