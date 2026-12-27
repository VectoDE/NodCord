import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { parseColor, requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const embedsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('embeds')
    .setDescription('Post a custom embed to this channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((option) =>
      option.setName('title').setDescription('Embed title.').setRequired(true).setMaxLength(256),
    )
    .addStringOption((option) =>
      option
        .setName('description')
        .setDescription('Embed description.')
        .setRequired(true)
        .setMaxLength(2000),
    )
    .addStringOption((option) =>
      option
        .setName('color')
        .setDescription('Hex colour, e.g. #5865f2.')
        .setRequired(false)
        .setMaxLength(32),
    )
    .addStringOption((option) =>
      option
        .setName('image')
        .setDescription('Optional https image URL.')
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
        t('bot.embeds.action'),
      ))
    ) {
      return;
    }
    const title = interaction.options.getString('title', true);
    const description = interaction.options.getString('description', true);
    const colorInput = interaction.options.getString('color');
    const image = interaction.options.getString('image');
    const card = new V2CardBuilder().setTitle(title).setDescription(description).setTimestamp();
    if (colorInput) {
      try {
        card.setColor(parseColor(colorInput).int);
      } catch (error) {
        await interaction.reply(
          v2Payload(error instanceof Error ? error.message : t('bot.embeds.invalidColour'), {
            ephemeral: true,
          }),
        );
        return;
      }
    } else {
      card.setColor('Blurple');
    }
    if (image) {
      let url: URL;
      try {
        url = new URL(image);
      } catch {
        await interaction.reply(v2Payload(t('bot.embeds.imageInvalidUrl'), { ephemeral: true }));
        return;
      }
      if (url.protocol !== 'https:') {
        await interaction.reply(v2Payload(t('bot.embeds.imageHttpsOnly'), { ephemeral: true }));
        return;
      }
      card.setImage(url.toString());
    }
    await interaction.reply(v2Payload(card));
  },
};

export default embedsCommand;
