import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const buttonBuilderCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('button-builder')
    .setDescription('Post a message with up to three link buttons.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((option) =>
      option.setName('text').setDescription('Message text.').setRequired(true).setMaxLength(1000),
    )
    .addStringOption((option) =>
      option
        .setName('label1')
        .setDescription('First button label.')
        .setRequired(true)
        .setMaxLength(80),
    )
    .addStringOption((option) =>
      option
        .setName('url1')
        .setDescription('First button https URL.')
        .setRequired(true)
        .setMaxLength(500),
    )
    .addStringOption((option) =>
      option
        .setName('label2')
        .setDescription('Second button label.')
        .setRequired(false)
        .setMaxLength(80),
    )
    .addStringOption((option) =>
      option
        .setName('url2')
        .setDescription('Second button https URL.')
        .setRequired(false)
        .setMaxLength(500),
    )
    .addStringOption((option) =>
      option
        .setName('label3')
        .setDescription('Third button label.')
        .setRequired(false)
        .setMaxLength(80),
    )
    .addStringOption((option) =>
      option
        .setName('url3')
        .setDescription('Third button https URL.')
        .setRequired(false)
        .setMaxLength(500),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction))) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageMessages,
        t('bot.buttonBuilder.action'),
      ))
    ) {
      return;
    }
    const text = interaction.options.getString('text', true);
    const row = new ActionRowBuilder<ButtonBuilder>();
    for (const index of [1, 2, 3]) {
      const label = interaction.options.getString(`label${index}`);
      const rawUrl = interaction.options.getString(`url${index}`);
      if (!label && !rawUrl) continue;
      if (!label || !rawUrl) {
        await interaction.reply(
          v2Payload(t('bot.buttonBuilder.needsBoth', { index }), { ephemeral: true }),
        );
        return;
      }
      let url: URL;
      try {
        url = new URL(rawUrl);
      } catch {
        await interaction.reply(
          v2Payload(t('bot.buttonBuilder.invalidUrl', { index }), { ephemeral: true }),
        );
        return;
      }
      if (url.protocol !== 'https:') {
        await interaction.reply(
          v2Payload(t('bot.buttonBuilder.httpsOnly', { index }), { ephemeral: true }),
        );
        return;
      }
      row.addComponents(
        new ButtonBuilder().setLabel(label).setStyle(ButtonStyle.Link).setURL(url.toString()),
      );
    }
    await interaction.reply(v2Payload(text, { actionRows: [row] }));
  },
};

export default buttonBuilderCommand;
