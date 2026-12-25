import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { formatDurationMs } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const uptimeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('uptime')
    .setDescription('Show how long the bot has been online.'),
  async execute(interaction, client) {
    const uptime = client.uptime ?? 0;
    const since = Math.floor((Date.now() - uptime) / 1000);
    await interaction.reply(
      v2Payload(`⏱️ Online for **${formatDurationMs(uptime)}** (since <t:${since}:F>).`),
    );
  },
};

export default uptimeCommand;
