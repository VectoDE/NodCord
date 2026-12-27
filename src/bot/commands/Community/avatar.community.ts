import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const COLOR_PRIMARY = 0x5865f2;
const MAX_SIZE = 4096;
const FALLBACK_SIZES = [4096, 2048, 1024, 512, 256];

const avatarCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription("Display a user's avatar.")
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user whose avatar you want to view.')
        .setRequired(false),
    )
    .addBooleanOption((option) =>
      option
        .setName('public')
        .setDescription('Show the avatar to everyone (default: private).')
        .setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const targetUser = interaction.options.getUser('user') ?? interaction.user;
    const isPublic = interaction.options.getBoolean('public') ?? false;

    const sizeLinks = FALLBACK_SIZES.map((size) => {
      const url = targetUser.displayAvatarURL({ size, forceStatic: false });
      return `[${size}px](${url})`;
    }).join(' • ');

    const avatarUrl = targetUser.displayAvatarURL({
      forceStatic: false,
      size: MAX_SIZE,
    });

    const card = new V2CardBuilder()
      .setColor(COLOR_PRIMARY)
      .setAuthor({
        name: `${targetUser.username}`,
        iconURL: avatarUrl,
      })
      .setTitle(t('bot.avatar.title'))
      .setDescription(t('bot.avatar.downloadSizes', { links: sizeLinks }))
      .setImage(avatarUrl)
      .setFooter({ text: t('bot.avatar.requestedBy', { user: interaction.user.tag }) })
      .setTimestamp();

    await interaction.reply(v2Payload(card, { ephemeral: !isPublic }));
  },
};

export default avatarCommand;
