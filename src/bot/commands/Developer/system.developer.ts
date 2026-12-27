import os from 'os';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

function toMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const systemCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('system')
    .setDescription('Show runtime system information. Bot owner only.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    const memory = process.memoryUsage();
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.system.title'))
      .addFields(
        { name: 'Node.js', value: process.version, inline: true },
        { name: t('bot.system.platform'), value: `${os.platform()} ${os.arch()}`, inline: true },
        { name: t('bot.system.cpuCores'), value: String(os.cpus().length), inline: true },
        { name: t('bot.system.processMemory'), value: toMb(memory.rss), inline: true },
        { name: t('bot.system.heapUsed'), value: toMb(memory.heapUsed), inline: true },
        {
          name: t('bot.system.memoryFree'),
          value: `${toMb(os.freemem())} / ${toMb(os.totalmem())}`,
          inline: true,
        },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default systemCommand;
