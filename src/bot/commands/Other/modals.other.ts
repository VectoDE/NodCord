import {
  ActionRowBuilder,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

export const FEEDBACK_MODAL_ID = 'modals.feedback';

/**
 * Modal showcase: opens a feedback form modal. Submissions are handled by
 * the modalSubmit event and acknowledged ephemerally.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder().setName('modals').setDescription('Open a feedback form modal.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction))) return;
    const modal = new ModalBuilder()
      .setCustomId(FEEDBACK_MODAL_ID)
      .setTitle(t('bot.modals.title'))
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('subject')
            .setLabel(t('bot.modals.subject'))
            .setStyle(TextInputStyle.Short)
            .setMaxLength(100)
            .setRequired(true),
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('message')
            .setLabel(t('bot.modals.message'))
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(1500)
            .setRequired(true),
        ),
      );
    await interaction.showModal(modal);
  },
};

export default command;
