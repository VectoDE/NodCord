import { SlashCommandBuilder } from 'discord.js';

import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import { settingString } from '@/bot/services/botConfig.service';
import { translatorForInteraction } from '@/i18n';
import { isDiscordAttachmentUrl } from '@/utils/discordAttachmentUrl.util';
import type { SlashCommandModule } from '@/bot/types';

const MAX_BANNER_BYTES = 10_000_000;

const botBannerCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('bot-banner')
    .setDescription("Update the bot's profile banner image.")
    .addAttachmentOption((option) =>
      option
        .setName('banner')
        .setDescription('The image file to use as the banner.')
        .setRequired(true),
    ),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    const ownerId = settingString('ownerId');
    if (!ownerId) {
      await interaction.reply(
        v2Payload(t('bot.common.ownerNotConfigured'), {
          ephemeral: true,
        }),
      );
      return;
    }

    if (interaction.user.id !== ownerId) {
      await interaction.reply(v2Payload(t('bot.common.notAuthorised'), { ephemeral: true }));
      return;
    }

    const attachment = interaction.options.getAttachment('banner', true);
    if (!isDiscordAttachmentUrl(attachment.url) || attachment.size > MAX_BANNER_BYTES) {
      await interaction.reply(v2Payload(t('bot.botBanner.invalidImage'), { ephemeral: true }));
      return;
    }
    const contentType = attachment.contentType ?? '';
    if (!contentType.startsWith('image/')) {
      await interaction.reply(v2Payload(t('bot.botBanner.invalidImage'), { ephemeral: true }));
      return;
    }

    if (!client.token) {
      await interaction.reply(v2Payload(t('bot.botBanner.noToken'), { ephemeral: true }));
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const response = await fetch(attachment.url, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) {
        throw new Error(`Failed to download banner (${response.status})`);
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > MAX_BANNER_BYTES) {
        throw new Error('Banner image is too large.');
      }
      const dataUri = `data:${contentType};base64,${buffer.toString('base64')}`;

      const patchResponse = await fetch('https://discord.com/api/v10/users/@me', {
        method: 'PATCH',
        headers: {
          Authorization: `Bot ${client.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ banner: dataUri }),
      });

      if (!patchResponse.ok) {
        const errorBody = await patchResponse.text().catch(() => patchResponse.statusText);
        throw new Error(`Failed to update banner (${patchResponse.status}): ${errorBody}`);
      }

      await interaction.editReply(v2EditPayload(t('bot.botBanner.updated')));
    } catch (error) {
      const message = error instanceof Error ? error.message : t('bot.botBanner.unknownError');
      await interaction.editReply(v2EditPayload(t('bot.botBanner.failed', { error: message })));
    }
  },
};

export default botBannerCommand;
