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
    if (!(await requireGuild(interaction))) return;
    if (
      !(await requirePermission(interaction, PermissionFlagsBits.ManageMessages, 'build cards'))
    ) {
      return;
    }
    const modal = new ModalBuilder()
      .setCustomId(CARD_BUILDER_MODAL_ID)
      .setTitle('Build a card')
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('title')
            .setLabel('Title')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(256)
            .setRequired(true),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('description')
            .setLabel('Description')
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(2000)
            .setRequired(true),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('color')
            .setLabel('Colour (hex, e.g. #5865f2)')
            .setStyle(TextInputStyle.Short)
            .setValue('#5865f2')
            .setRequired(true),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('image')
            .setLabel('Image URL (optional)')
            .setStyle(TextInputStyle.Short)
            .setRequired(false),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('thumbnail')
            .setLabel('Thumbnail URL (optional)')
            .setStyle(TextInputStyle.Short)
            .setRequired(false),
        ),
      );
    await interaction.showModal(modal);
  },
};

export default command;
