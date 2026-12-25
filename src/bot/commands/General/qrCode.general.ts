import { AttachmentBuilder, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload, v2Payload } from '@/bot/components/v2';

import { translatorForInteraction } from '@/i18n';
import { generateQRCodePNG } from '@/utils/qrCode.util';
import type { SlashCommandModule } from '@/bot/types';

const qrCodeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('qr-code')
    .setDescription('Generate a QR code image for a text or link.')
    .addStringOption((option) =>
      option
        .setName('text')
        .setDescription('Text or URL to encode (max 1000 characters).')
        .setRequired(true)
        .setMaxLength(1000),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const text = interaction.options.getString('text', true).trim();
    if (!text) {
      await interaction.reply(v2Payload(t('bot.qrcode.provideText'), { ephemeral: true }));
      return;
    }
    await interaction.deferReply();
    try {
      const png = await generateQRCodePNG(text, { width: 512 });
      const attachment = new AttachmentBuilder(png, { name: 'qr-code.png' });
      const card = new V2CardBuilder()
        .setDescription(t('bot.qrcode.description', { text: text.slice(0, 200) }))
        .setImage('attachment://qr-code.png');
      await interaction.editReply({ ...v2EditPayload(card), files: [attachment] });
    } catch {
      await interaction.editReply(v2EditPayload(t('bot.qrcode.failed')));
    }
  },
};

export default qrCodeCommand;
