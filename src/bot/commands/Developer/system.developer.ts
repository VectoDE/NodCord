import os from 'os';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

function toMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const systemCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('system')
    .setDescription('Show runtime system information. Bot owner only.'),
  async execute(interaction) {
    if (!(await requireBotOwner(interaction))) return;
    const memory = process.memoryUsage();
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('🖥️ System')
      .addFields(
        { name: 'Node.js', value: process.version, inline: true },
        { name: 'Platform', value: `${os.platform()} ${os.arch()}`, inline: true },
        { name: 'CPU cores', value: String(os.cpus().length), inline: true },
        { name: 'Process memory (RSS)', value: toMb(memory.rss), inline: true },
        { name: 'Heap used', value: toMb(memory.heapUsed), inline: true },
        {
          name: 'System memory free',
          value: `${toMb(os.freemem())} / ${toMb(os.totalmem())}`,
          inline: true,
        },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default systemCommand;
