import { AttachmentBuilder, SlashCommandBuilder } from 'discord.js';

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
    const text = interaction.options.getString('text', true).trim();
    if (!text) {
      await interaction.reply({ content: 'Please provide a text.', ephemeral: true });
      return;
    }
    await interaction.deferReply();
    try {
      const png = await generateQRCodePNG(text, { width: 512 });
      const attachment = new AttachmentBuilder(png, { name: 'qr-code.png' });
      await interaction.editReply({
        content: `QR code for: ${text.slice(0, 200)}`,
        files: [attachment],
      });
    } catch {
      await interaction.editReply('I could not generate a QR code for that input.');
    }
  },
};

export default qrCodeCommand;
