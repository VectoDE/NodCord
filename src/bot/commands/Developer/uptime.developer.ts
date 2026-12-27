import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { formatDurationMs } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const uptimeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('uptime')
    .setDescription('Show how long the bot has been online.'),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    const uptime = client.uptime ?? 0;
    const since = Math.floor((Date.now() - uptime) / 1000);
    await interaction.reply(
      v2Payload(t('bot.uptime.online', { uptime: formatDurationMs(uptime), since })),
    );
  },
};

export default uptimeCommand;
