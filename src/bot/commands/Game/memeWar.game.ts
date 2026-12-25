import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const THEMES = [
  'Monday morning',
  'the Wi-Fi drops during a game',
  'one more episode at 2 a.m.',
  'the group project',
  'patch day',
  'low battery, no charger',
] as const;

/**
 * Caption battle: two members get a theme, post their captions, and the
 * channel votes with reactions on the battle message.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('meme-war')
    .setDescription('Caption battle against another member; the channel votes.')
    .addUserOption((option) =>
      option.setName('opponent').setDescription('Opponent member.').setRequired(true),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const opponent = interaction.options.getUser('opponent', true);
    if (opponent.bot || opponent.id === interaction.user.id) {
      await interaction.reply(
        v2Payload('Pick another member as your opponent.', { ephemeral: true }),
      );
      return;
    }
    const theme = THEMES[Math.floor(Math.random() * THEMES.length)];
    const message = await interaction.reply({
      ...v2Payload(
        `🖼️ **Meme War!** ${interaction.user} 🆚 ${opponent}\nTheme: **${theme}**\nBoth post your best caption or meme below, then everyone votes: 1️⃣ for ${interaction.user}, 2️⃣ for ${opponent}.`,
      ),
      fetchReply: true,
    });
    await message.react('1️⃣').catch(() => undefined);
    await message.react('2️⃣').catch(() => undefined);
  },
};

export default command;
